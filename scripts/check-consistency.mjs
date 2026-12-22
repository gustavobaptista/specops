#!/usr/bin/env node
// SpecOps consistency check — zero dependencies, Node 18+.
//
// A role is only "in the squad" when it shows up everywhere a reader or the orchestrator
// looks for it. Adding an agent file and forgetting the README, an illustration or the
// pipeline has already happened twice in this repo; this script makes it a CI failure.
//
//   node scripts/check-consistency.mjs          # exit 1 on any error
//
// What it checks:
//   1. Agents      — frontmatter (name = filename, description, tools, model) + a Step 0
//                    that loads the project context.
//   2. Visibility  — every agent appears in README.md, docs/methodology.md and both
//                    illustrations (assets/hero.svg, assets/structure.svg).
//   3. Entry point — every agent is invoked by a workflow or a command (or is listed in
//                    KNOWN_GAPS below, which must stay honest).
//   4. References  — every agentType in a workflow and every Workflow({ name }) in a
//                    command resolves to a real file; workflow meta.name = filename.
//   5. Commands    — frontmatter description; listed in README.md and in structure.svg.
//   6. Counts      — "N agents" / "N commands" in structure.svg and the README's
//                    "the <N> roles" match what is on disk.
//   7. Links       — relative Markdown links resolve to existing files.
//   8. Leaks       — no origin-project names or local machine paths in public files.

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname, resolve, relative, extname, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

// SPECOPS_ROOT lets the self-test run the check against a mutated copy of the repo.
const ROOT = process.env.SPECOPS_ROOT
  ? resolve(process.env.SPECOPS_ROOT)
  : resolve(dirname(fileURLToPath(import.meta.url)), '..')

// ─── Configuration ──────────────────────────────────────────────────────────────
// How an agent may be written for humans (illustrations, prose). Its file name always counts.
const DISPLAY_ALIASES = {
  'devils-advocate': ["devil's advocate"],
}

// Agents that are known NOT to have an entry point yet (no command, no workflow).
// They are reported as warnings. When you add the entry point, remove the agent from here —
// the check fails if an agent listed here is already wired, so this list cannot go stale.
const KNOWN_GAPS = {
  auditor:      'needs /sdd-audit',
  investigator: 'needs /sdd-incident',
  guardian:     'needs a deploy-watch entry point',
}

// Words that must never appear in a public file (origin project, local machine paths).
const LEAK_PATTERNS = [
  /\bbeer ?xp\b/i,
  /[A-Za-z]:[\\/]Users[\\/]/,
  /\/c\/Users\//,
]
// This file names the patterns on purpose.
const LEAK_IGNORE = new Set(['scripts/check-consistency.mjs'])

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight',
  'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen', 'twenty']

// ─── Helpers ────────────────────────────────────────────────────────────────────
const errors = []
const warnings = []
const fail = (msg) => errors.push(msg)
const warn = (msg) => warnings.push(msg)

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8')
const exists = (rel) => existsSync(join(ROOT, rel))
const listDir = (rel, ext) => exists(rel)
  ? readdirSync(join(ROOT, rel)).filter(f => f.endsWith(ext)).sort()
  : []

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// Word match that treats '-' as part of a name (so `qa` doesn't match `qa-report`).
const mentions = (text, word) =>
  new RegExp(`(?<![\\w-])${escapeRe(word)}(?![\\w-])`, 'i').test(text)
const mentionsAgent = (text, name) =>
  [name, ...(DISPLAY_ALIASES[name] || [])].some(w => mentions(text, w))

function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!m) return null
  const fm = {}
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_-]+):\s*(.*)$/)
    if (kv) fm[kv[1]] = kv[2].trim()
  }
  return fm
}

// SVG: only the human-visible text (<text>/<tspan> content + <title>/<desc>), entities decoded.
function svgText(svg) {
  const inner = [...svg.matchAll(/<(text|tspan|title|desc)\b[^>]*>([^<]*)/g)].map(m => m[2])
  return inner.join(' ')
    .replace(/&apos;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === '.git' || entry === 'node_modules') continue
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

// ─── Inventory ──────────────────────────────────────────────────────────────────
const agents    = listDir('agents', '.md').map(f => f.replace(/\.md$/, ''))
const commands  = listDir('commands', '.md').map(f => f.replace(/\.md$/, ''))
const workflows = listDir('workflows', '.js').map(f => f.replace(/\.js$/, ''))

const readme      = read('README.md')
const methodology = read('docs/methodology.md')
const hero        = svgText(read('assets/hero.svg'))
const structure   = svgText(read('assets/structure.svg'))
const workflowSrc = Object.fromEntries(workflows.map(w => [w, read(`workflows/${w}.js`)]))
const commandSrc  = Object.fromEntries(commands.map(c => [c, read(`commands/${c}.md`)]))

// ─── 1. Agent files ─────────────────────────────────────────────────────────────
for (const a of agents) {
  const text = read(`agents/${a}.md`)
  const fm = frontmatter(text)
  if (!fm) { fail(`agents/${a}.md: missing YAML frontmatter`); continue }
  if (fm.name !== a) fail(`agents/${a}.md: frontmatter name "${fm.name}" ≠ file name "${a}"`)
  for (const key of ['description', 'tools', 'model']) {
    if (!fm[key]) fail(`agents/${a}.md: frontmatter is missing "${key}"`)
  }
  if (!/Step 0/.test(text) || !/project-profile\.md/.test(text)) {
    fail(`agents/${a}.md: no "Step 0" that loads .claude/project-profile.md (every agent is config-driven)`)
  }
}

// ─── 2. Visibility ──────────────────────────────────────────────────────────────
const SURFACES = [
  ['README.md', readme],
  ['docs/methodology.md', methodology],
  ['assets/hero.svg', hero],
  ['assets/structure.svg', structure],
]
for (const a of agents) {
  for (const [file, text] of SURFACES) {
    if (!mentionsAgent(text, a)) fail(`agent "${a}" does not appear in ${file}`)
  }
}

// ─── 3. Entry points ────────────────────────────────────────────────────────────
const entrySources = [
  ...Object.entries(workflowSrc).map(([w, t]) => [`workflows/${w}.js`, t]),
  ...Object.entries(commandSrc).map(([c, t]) => [`commands/${c}.md`, t]),
]
for (const a of agents) {
  const wiredIn = entrySources.filter(([, t]) => mentionsAgent(t, a)).map(([f]) => f)
  if (KNOWN_GAPS[a]) {
    if (wiredIn.length) {
      fail(`agent "${a}" is listed in KNOWN_GAPS but is already wired (${wiredIn.join(', ')}) — remove it from KNOWN_GAPS`)
    } else {
      warn(`agent "${a}" has no entry point yet (${KNOWN_GAPS[a]})`)
    }
  } else if (!wiredIn.length) {
    fail(`agent "${a}" is not invoked by any workflow or command — add an entry point (or list it in KNOWN_GAPS with a reason)`)
  }
}
for (const a of Object.keys(KNOWN_GAPS)) {
  if (!agents.includes(a)) fail(`KNOWN_GAPS lists "${a}", which has no agents/${a}.md`)
}

// ─── 4. References ──────────────────────────────────────────────────────────────
for (const [w, src] of Object.entries(workflowSrc)) {
  const metaName = src.match(/export const meta\s*=\s*\{[\s\S]*?name:\s*'([^']+)'/)
  if (!metaName) fail(`workflows/${w}.js: no meta.name`)
  else if (metaName[1] !== w) fail(`workflows/${w}.js: meta.name "${metaName[1]}" ≠ file name "${w}"`)
  for (const m of src.matchAll(/agentType:\s*'([^']+)'/g)) {
    if (!agents.includes(m[1])) fail(`workflows/${w}.js: agentType '${m[1]}' has no agents/${m[1]}.md`)
  }
}
for (const [c, src] of Object.entries(commandSrc)) {
  for (const m of src.matchAll(/Workflow\(\{\s*name:\s*'([^']+)'/g)) {
    if (!workflows.includes(m[1])) fail(`commands/${c}.md: Workflow name '${m[1]}' has no workflows/${m[1]}.js`)
  }
}

// ─── 5. Commands ────────────────────────────────────────────────────────────────
// structure.svg may list commands compactly as /sdd-{init, run, feature}.
const braceGroups = [...structure.matchAll(/\/sdd-\{([^}]*)\}/g)]
  .flatMap(m => m[1].split(',').map(s => `sdd-${s.trim()}`))
for (const c of commands) {
  const fm = frontmatter(commandSrc[c])
  if (!fm || !fm.description) fail(`commands/${c}.md: frontmatter is missing "description"`)
  if (!readme.includes(`/${c}`)) fail(`command "/${c}" is not mentioned in README.md`)
  if (!structure.includes(`/${c}`) && !braceGroups.includes(c)) {
    fail(`command "/${c}" is not listed in assets/structure.svg`)
  }
}
for (const w of workflows) {
  if (!structure.includes(`${w}.js`)) fail(`workflow "${w}.js" is not listed in assets/structure.svg`)
}

// ─── 6. Counts ──────────────────────────────────────────────────────────────────
const agentCount = structure.match(/(\d+)\s+agents\b/)
if (!agentCount) fail('assets/structure.svg: no "N agents" in the footer')
else if (+agentCount[1] !== agents.length) {
  fail(`assets/structure.svg says ${agentCount[1]} agents, agents/ has ${agents.length}`)
}
const commandCount = structure.match(/(\d+)\s+commands\b/)
if (commandCount && +commandCount[1] !== commands.length) {
  fail(`assets/structure.svg says ${commandCount[1]} commands, commands/ has ${commands.length}`)
}
for (const m of readme.matchAll(/the (\w+) roles/gi)) {
  const n = NUMBER_WORDS.indexOf(m[1].toLowerCase())
  if (n !== -1 && n !== agents.length) {
    fail(`README.md says "the ${m[1]} roles", agents/ has ${agents.length}`)
  }
}

// ─── 7. Markdown links ──────────────────────────────────────────────────────────
const allFiles = walk(ROOT)
for (const full of allFiles.filter(f => extname(f) === '.md')) {
  const rel = relative(ROOT, full).replace(/\\/g, '/')
  const text = readFileSync(full, 'utf8').replace(/```[\s\S]*?```/g, '')  // skip code blocks
  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1].split('#')[0]
    if (!target || /^[a-z]+:/i.test(target) || target.startsWith('#')) continue
    const abs = resolve(dirname(full), target)
    // Templates link to their siblings by their post-copy name (charter.md → decisions.md).
    const asTemplate = rel.startsWith('templates/') && abs.replace(/\.md$/, '.template.md')
    if (!existsSync(abs) && !(asTemplate && existsSync(asTemplate))) {
      fail(`${rel}: broken link → ${m[1]}`)
    }
  }
}

// ─── 8. Leaks ───────────────────────────────────────────────────────────────────
const TEXT_EXT = new Set(['.md', '.js', '.mjs', '.json', '.yml', '.yaml', '.svg', '.sh', '.ps1', '.txt'])
for (const full of allFiles.filter(f => TEXT_EXT.has(extname(f)))) {
  const rel = relative(ROOT, full).replace(/\\/g, '/')
  if (LEAK_IGNORE.has(rel)) continue
  const lines = readFileSync(full, 'utf8').split(/\r?\n/)
  lines.forEach((line, i) => {
    for (const re of LEAK_PATTERNS) {
      if (re.test(line)) fail(`${rel}:${i + 1}: possible leak (${re}) → ${line.trim().slice(0, 80)}`)
    }
  })
}

// ─── Report ─────────────────────────────────────────────────────────────────────
console.log(`SpecOps consistency — ${agents.length} agents, ${commands.length} commands, ${workflows.length} workflows`)
for (const w of warnings) console.log(`  ⚠️  ${w}`)
for (const e of errors) console.log(`  ❌ ${e}`)
if (errors.length) {
  console.log(`\n${errors.length} error(s). See docs/porting-guide.md → "Checklist" for where a role must appear.`)
  process.exit(1)
}
console.log(`  ✅ all checks passed${warnings.length ? ` (${warnings.length} known gap(s))` : ''}`)
