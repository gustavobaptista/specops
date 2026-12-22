// Self-test for check-consistency.mjs: the clean repo must pass, and each kind of drift
// the check exists to catch must make it fail with the right message.
//
//   node --test scripts/
//
// Each case copies the repo to a temp dir, applies one mutation, and runs the check there.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, rmSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SCRIPT = join(REPO, 'scripts', 'check-consistency.mjs')

function runOn(mutate) {
  const dir = mkdtempSync(join(tmpdir(), 'specops-check-'))
  try {
    cpSync(REPO, dir, { recursive: true, filter: (src) => !/[\\/]\.git([\\/]|$)/.test(src) })
    if (mutate) mutate(dir)
    const r = spawnSync(process.execPath, [SCRIPT], {
      env: { ...process.env, SPECOPS_ROOT: dir }, encoding: 'utf8',
    })
    return { code: r.status, out: r.stdout + r.stderr }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const edit = (dir, rel, fn) => writeFileSync(join(dir, rel), fn(readFileSync(join(dir, rel), 'utf8')))
const AGENT = (name) => `---\nname: ${name}\ndescription: test role\ntools: Read\nmodel: sonnet\n---\n\n## Step 0\nRead .claude/project-profile.md.\n`

test('the repository as committed passes', () => {
  const r = runOn(null)
  assert.equal(r.code, 0, r.out)
})

test('a new agent that appears nowhere else fails on every surface and on the count', () => {
  const r = runOn(dir => writeFileSync(join(dir, 'agents', 'scribe.md'), AGENT('scribe')))
  assert.equal(r.code, 1)
  for (const surface of ['README.md', 'docs/methodology.md', 'assets/hero.svg', 'assets/structure.svg']) {
    assert.match(r.out, new RegExp(`"scribe" does not appear in ${surface.replace('.', '\\.')}`))
  }
  assert.match(r.out, /"scribe" is not invoked by any workflow or command/)
  assert.match(r.out, /structure\.svg says \d+ agents, agents\/ has \d+/)
})

test('frontmatter name must match the file name', () => {
  const r = runOn(dir => edit(dir, 'agents/qa.md', t => t.replace('name: qa', 'name: qa-validator')))
  assert.equal(r.code, 1)
  assert.match(r.out, /agents\/qa\.md: frontmatter name "qa-validator" ≠ file name "qa"/)
})

test('an agent without Step 0 fails', () => {
  const r = runOn(dir => edit(dir, 'agents/planner.md', t => t.replaceAll('Step 0', 'Step zero')))
  assert.equal(r.code, 1)
  assert.match(r.out, /agents\/planner\.md: no "Step 0"/)
})

test('an agent missing from an illustration fails', () => {
  const r = runOn(dir => edit(dir, 'assets/hero.svg', t => t.replaceAll('ui-designer', 'designer')))
  assert.equal(r.code, 1)
  assert.match(r.out, /"ui-designer" does not appear in assets\/hero\.svg/)
})

test('a workflow agentType without an agent file fails', () => {
  const r = runOn(dir => edit(dir, 'workflows/review-loop.js', t => t.replace("agentType: 'reviewer'", "agentType: 'pr-reviewer'")))
  assert.equal(r.code, 1)
  assert.match(r.out, /agentType 'pr-reviewer' has no agents\/pr-reviewer\.md/)
})

test('a command that calls an unknown workflow fails', () => {
  const r = runOn(dir => edit(dir, 'commands/sdd-review.md', t => t.replace("name: 'review-loop'", "name: 'review-loop-v2'")))
  assert.equal(r.code, 1)
  assert.match(r.out, /Workflow name 'review-loop-v2' has no workflows\/review-loop-v2\.js/)
})

test('a new command missing from README and the repository map fails', () => {
  const r = runOn(dir => writeFileSync(join(dir, 'commands', 'sdd-ship.md'), '---\ndescription: ship it\n---\n'))
  assert.equal(r.code, 1)
  assert.match(r.out, /"\/sdd-ship" is not mentioned in README\.md/)
  assert.match(r.out, /"\/sdd-ship" is not listed in assets\/structure\.svg/)
  assert.match(r.out, /structure\.svg says \d+ commands, commands\/ has \d+/)
})

test('wiring an agent listed in KNOWN_GAPS forces the list to be updated', () => {
  const r = runOn(dir => appendFileSync(join(dir, 'commands', 'sdd-run.md'), '\nRun the `auditor` before a release.\n'))
  assert.equal(r.code, 1)
  assert.match(r.out, /"auditor" is listed in KNOWN_GAPS but is already wired/)
})

test('a broken relative link fails', () => {
  const r = runOn(dir => appendFileSync(join(dir, 'docs', 'methodology.md'), '\nSee [the guide](missing-guide.md).\n'))
  assert.equal(r.code, 1)
  assert.match(r.out, /docs\/methodology\.md: broken link → missing-guide\.md/)
})

test('an origin-project name or a local path in a public file fails', () => {
  const origin = 'Beer' + 'XP'                   // split so this file doesn't trip the check
  const path = 'C:' + '/Users/someone/project'
  const r = runOn(dir => appendFileSync(join(dir, 'README.md'), `\nPorted from ${origin} at ${path}.\n`))
  assert.equal(r.code, 1)
  assert.match(r.out, /README\.md:\d+: possible leak/)
})
