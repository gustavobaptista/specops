export const meta = {
  name: 'feature-pipeline',
  description: 'Stack-agnostic feature pipeline: profile → spec → design → measure → tasks → parallel impl → QA → local review → draft PRs → review → ready',
  phases: [
    { title: 'Profile',        detail: 'Read project-profile.md → resolve subprojects, paths, prefixes' },
    { title: 'Preflight',      detail: 'Inspect current state of spec & tasks' },
    { title: 'Spec',           detail: 'Generate or validate spec.md' },
    { title: 'Design',         detail: 'ui-designer → ui-spec.md (UI features only)' },
    { title: 'Measure',        detail: 'analyst → analytics-spec.md (hypothesis, metrics, events, readout date)' },
    { title: 'Tasks',          detail: 'Generate or validate tasks.md and detect subprojects' },
    { title: 'Implementation', detail: 'Implementers run in parallel (one per subproject)' },
    { title: 'QA',             detail: 'Validate business rules (up to 2 attempts)' },
    { title: 'Local Review',   detail: 'reviewer in Local mode + CI parity, fix before any PR (0 CI cost, up to 3 cycles)' },
    { title: 'PR',             detail: 'Open DRAFT Pull Requests to the profile PR target' },
    { title: 'Review',         detail: 'Confirm the CI review, fix while in draft, then mark ready (heavy CI runs once)' },
  ],
}

// ─── Input ─────────────────────────────────────────────────────────────────────
// Invoke with: Workflow({ scriptPath: '...', args: { specDir: 'docs/specs/2026-06-27-my-feature' } })
// Everything else — subprojects, dirs, prefixes, implementer defs — comes from the
// project profile, NOT from this file. That is what makes this pipeline reusable.
const specDir = (args && args.specDir)
if (!specDir) throw new Error('Pass args.specDir, e.g. { specDir: "docs/specs/2026-06-27-my-feature" }')

// ─── GATE 0 — Profile ───────────────────────────────────────────────────────────
// Read .claude/project-profile.md and return the machine-readable config the rest
// of the pipeline runs on. This replaces all the hardcoded path/prefix constants.
phase('Profile')

const PROFILE_SCHEMA = {
  type: 'object',
  required: ['repoRoot', 'specsDir', 'worktreeRoot', 'prTarget', 'requiredSpecSections', 'subprojects'],
  properties: {
    repoRoot:     { type: 'string' },
    prTarget:     { type: 'string' },  // the branch PRs always target (GitFlow), e.g. "develop"

    specsDir:     { type: 'string' },
    worktreeRoot: { type: 'string' },
    requiredSpecSections: { type: 'array', items: { type: 'string' } },
    subprojects: {
      type: 'array',
      items: {
        type: 'object',
        required: ['key', 'dir', 'prefix', 'implementerDef'],
        properties: {
          key:            { type: 'string' },  // e.g. "backend"
          dir:            { type: 'string' },  // absolute path
          prefix:         { type: 'string' },  // e.g. "B" — task id prefix
          implementerDef: { type: 'string' },  // absolute path to the implementer .md
        },
      },
    },
  },
}

const profile = await agent(`
Read .claude/project-profile.md and return its configuration as JSON.
Extract: repoRoot, specsDir, worktreeRoot, prTarget (the branch PRs always target), requiredSpecSections, and the full subprojects
table (key, absolute dir, task prefix, absolute implementer-def path).
`, { label: 'read-profile', phase: 'Profile', schema: PROFILE_SCHEMA })

if (!profile) throw new Error('Could not read .claude/project-profile.md. Run /sdd-init first.')

const REQUIRED_SPEC_SECTIONS = profile.requiredSpecSections
const SP = Object.fromEntries(profile.subprojects.map(s => [s.key, s]))
const ALL_KEYS = profile.subprojects.map(s => s.key)
const featureName = specDir.split('/').pop() || 'feature'
const WORKTREE_ROOT = profile.worktreeRoot
const PR_TARGET = profile.prTarget || 'develop'

log(`Profile loaded — subprojects: ${ALL_KEYS.join(', ')}`)
log(`Pipeline starting: ${specDir}`)

// ─── GATE 1 — Preflight ─────────────────────────────────────────────────────────
phase('Preflight')

const preflight = await agent(`
You are the pipeline orchestrator. Inspect the current state of ${specDir}.

Do exactly this (use Read/Glob):
1. Try to read ${specDir}/brief.md — extract the feature title if present.
2. Try to read ${specDir}/spec.md — check it has ALL required sections:
   ${REQUIRED_SPEC_SECTIONS.join(', ')}.
3. Try to read ${specDir}/tasks.md:
   a. Check it has tasks with IDs (prefixes: ${ALL_KEYS.map(k => SP[k].prefix).join(', ')}, plus E2E).
   b. For EACH task, read the status emoji at the start of the line:
      ✅ = done | 🔄 = in progress | ⬜ = pending (or no emoji = pending).
   c. Return the IDs grouped by status.

If neither brief.md nor spec.md exists, report hasBrief=false and specExists=false.
`, {
  label: 'preflight',
  phase: 'Preflight',
  schema: {
    type: 'object',
    required: ['hasBrief', 'specExists', 'specComplete', 'tasksExist', 'tasksComplete', 'subprojects'],
    properties: {
      featureTitle:    { type: 'string' },
      hasBrief:        { type: 'boolean' },
      specExists:      { type: 'boolean' },
      specComplete:    { type: 'boolean' },
      specMissing:     { type: 'array', items: { type: 'string' } },
      tasksExist:      { type: 'boolean' },
      tasksComplete:   { type: 'boolean' },
      subprojects:     { type: 'array', items: { type: 'string' } },
      tasksDone:       { type: 'array', items: { type: 'string' } },
      tasksInProgress: { type: 'array', items: { type: 'string' } },
      tasksPending:    { type: 'array', items: { type: 'string' } },
    },
  },
})

if (!preflight) throw new Error('Preflight failed — check the directory exists.')
if (!preflight.hasBrief && !preflight.specExists) {
  throw new Error(
    `No brief.md or spec.md found in ${specDir}.\n` +
    'Run discovery first to generate brief.md.'
  )
}

log(`Feature: ${preflight.featureTitle || specDir}`)

// ─── GATE 2 — Spec ───────────────────────────────────────────────────────────────
if (!preflight.specExists || !preflight.specComplete) {
  phase('Spec')
  log('Generating spec.md via architect...')

  const specResult = await agent(
    `Generate the spec for the feature in: ${specDir}/brief.md\nSave spec.md to ${specDir}/spec.md`,
    { label: 'architect', phase: 'Spec', agentType: 'architect' }
  )
  if (!specResult) throw new Error('architect failed — check brief.md.')

  const specCheck = await agent(`
Read ${specDir}/spec.md and verify it contains ALL sections:
${REQUIRED_SPEC_SECTIONS.join(', ')}.
Respond only with JSON.
  `, {
    label: 'validate-spec',
    phase: 'Spec',
    schema: {
      type: 'object',
      required: ['valid', 'missingSections'],
      properties: {
        valid:           { type: 'boolean' },
        missingSections: { type: 'array', items: { type: 'string' } },
      },
    },
  })

  if (!specCheck || !specCheck.valid) {
    const missing = (specCheck && specCheck.missingSections) || ['unknown']
    throw new Error(`spec.md generated but incomplete. Missing sections: ${missing.join(', ')}.`)
  }
  log('✅ spec.md generated and validated')
}

// ─── GATE 2.5 — Design (UI features only) ────────────────────────────────────────
// ui-designer turns spec.md into ui-spec.md for features that have a UI surface. It
// self-skips backend-only features. Non-fatal: a missing ui-spec never blocks the run.
phase('Design')
const design = await agent(
  `Read ${specDir}/spec.md and the project profile. If this feature touches any UI ` +
  `surface (a subproject the profile marks as frontend/UI), produce ${specDir}/ui-spec.md ` +
  `following your role. If it is backend-only, do nothing and say so. If ` +
  `${specDir}/ui-spec.md already exists and is complete, leave it untouched.`,
  { label: 'ui-designer', phase: 'Design', agentType: 'ui-designer' }
)
log(design ? '✅ Design step done (ui-spec.md produced when UI is involved)' : '⚠️ ui-designer skipped — continuing')

// ─── GATE 2.6 — Measure (every feature) ──────────────────────────────────────────
// analyst (PLAN) turns the brief's success metrics into analytics-spec.md, after the
// design (ui-spec screens/actions are where events fire) and before tasks (so the
// instrumentation tasks are born in tasks.md). Runs for backend-only features too; the
// analyst writes "Scope: N/A" when there is nothing to measure. Non-fatal, like Design.
// If tasks.md already exists the planner will not run again, so an analytics-spec made
// now would have no tasks — skip and warn instead.
phase('Measure')
if (preflight.tasksExist && preflight.tasksComplete) {
  log('⚠️ tasks.md already exists — analyst skipped. Run it by hand and add the instrumentation tasks if analytics-spec.md is missing.')
} else {
  const measure = await agent(
    `PLAN mode. Read ${specDir}/spec.md (and ${specDir}/brief.md and ${specDir}/ui-spec.md if ` +
    `they exist) plus the project profile. Produce ${specDir}/analytics-spec.md following your ` +
    `role and update the tracking plan the profile points to. If ${specDir}/analytics-spec.md ` +
    `already exists and is complete, leave it untouched; if it exists but is incomplete, complete ` +
    `only the missing sections with Edit.`,
    { label: 'analyst', phase: 'Measure', agentType: 'analyst' }
  )
  log(measure ? '✅ Measure step done (analytics-spec.md)' : '⚠️ analyst skipped — continuing')
}

// ─── GATE 3 — Tasks ──────────────────────────────────────────────────────────────
let subprojects = (preflight.subprojects || []).filter(k => ALL_KEYS.includes(k))

if (!preflight.tasksExist || !preflight.tasksComplete) {
  phase('Tasks')
  log('Generating tasks.md via planner...')

  const taskResult = await agent(
    `Generate the tasks from the spec: ${specDir}/spec.md`,
    { label: 'planner', phase: 'Tasks', agentType: 'planner' }
  )
  if (!taskResult) throw new Error('planner failed — check spec.md.')

  const prefixList = ALL_KEYS.map(k => `- ${k}: prefix ${SP[k].prefix} (e.g. ${SP[k].prefix}0-001)`).join('\n')
  const tasksCheck = await agent(`
Read ${specDir}/tasks.md and identify which subprojects have tasks:
${prefixList}
Include only subprojects with at least 1 task. Return their keys.
  `, {
    label: 'detect-subprojects',
    phase: 'Tasks',
    schema: {
      type: 'object',
      required: ['subprojects'],
      properties: { subprojects: { type: 'array', items: { type: 'string' } } },
    },
  })

  if (tasksCheck && tasksCheck.subprojects.length > 0) {
    subprojects = tasksCheck.subprojects.filter(k => ALL_KEYS.includes(k))
  }
  if (subprojects.length === 0) throw new Error('No subprojects detected in tasks. Check tasks.md.')
  log(`✅ tasks.md generated — subprojects: ${subprojects.join(', ')}`)
}

// ─── GATE 4 — Implementation (parallel) ──────────────────────────────────────────
phase('Implementation')
log(`Implementing in parallel: ${subprojects.join(' + ')}`)

const runImplementers = async (gapContext) => {
  const done       = preflight.tasksDone       || []
  const inProgress = preflight.tasksInProgress || []
  const pending    = preflight.tasksPending    || []
  const taskStatusNote = done.length > 0 ? `

--- CURRENT TASK STATE (read tasks.md and verify before starting) ---
✅ Done — do NOT reimplement: ${done.join(', ')}
🔄 In progress — resume here: ${inProgress.length ? inProgress.join(', ') : '(none)'}
⬜ Pending — implement in order: ${pending.length ? pending.join(', ') : '(none)'}

MANDATORY: mark 🔄 in tasks.md BEFORE writing code for each task; mark ✅ as soon as
tests pass. Without this marking the pipeline cannot resume correctly.
---` : ''

  const runningSps = subprojects.filter(sp => {
    if (gapContext) return !!gapContext[sp]
    const prefix = SP[sp].prefix
    const hasPendingOrInProgress = [...inProgress, ...pending].some(id => id.startsWith(prefix))
    const hasDone = done.some(id => id.startsWith(prefix))
    if (!hasPendingOrInProgress && hasDone) {
      log(`${sp}: all tasks ✅ — implementer skipped (workflow resume)`)
      return false
    }
    return true
  })

  const thunks = runningSps.map(sp => () => {
    const { dir, implementerDef: defPath, prefix } = SP[sp]
    const wt = `${WORKTREE_ROOT}/${sp}-${featureName}`
    const gapNote = gapContext && gapContext[sp]
      ? `\n\n--- GAPS FOUND BY QA (fix before finishing) ---\n${gapContext[sp]}\n---`
      : ''
    return agent(`
Read ${defPath} and follow ALL its instructions to implement the ${sp} side of the feature.

Input: ${specDir}/tasks.md${taskStatusNote}${gapNote}

━━━ MANDATORY ISOLATION — git worktree ━━━
Instead of "git checkout" directly in ${dir} (which pollutes other agents' staging area),
create an isolated worktree BEFORE writing any code:

  git -C ${dir} worktree remove ${wt} --force 2>/dev/null || true
  git -C ${dir} fetch origin
  git -C ${dir} worktree add ${wt} origin/${PR_TARGET}
  cd ${wt}
  git checkout -b feature/${sp}-${featureName}

Do ALL commits, pushes and builds from ${wt}. After pushing the branch:
  git -C ${dir} worktree remove ${wt} --force

━━━ tasks.md — edit ONLY your prefix ━━━
When updating ${specDir}/tasks.md, modify ONLY task lines with prefix ${prefix}
(e.g. ${prefix}0-001). Do not touch other prefixes — line-disjoint edits merge cleanly
between parallel agents.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      { label: `${sp}-implementer`, phase: 'Implementation' })
  })

  const runResults = await parallel(thunks)
  return subprojects.map(sp => {
    const idx = runningSps.indexOf(sp)
    if (idx === -1) return true // skipped = all done = success
    return runResults[idx]
  })
}

const runFixers = async (blockersBySubproject, openedPRs) => {
  const thunks = openedPRs
    .filter(pr => blockersBySubproject[pr.subproject])
    .map(pr => () => {
      const { dir, implementerDef: defPath } = SP[pr.subproject]
      const wt = `${WORKTREE_ROOT}/${pr.subproject}-${featureName}-fix-${pr.number}`
      const blockers = blockersBySubproject[pr.subproject]
      return agent(`
Read ${defPath} for the project's code standards.

Code already exists on the PR branch ${pr.url}.
Your only task is to FIX the following blockers raised by the code reviewer:

${blockers}

━━━ MANDATORY ISOLATION — git worktree ━━━
Do NOT checkout directly in ${dir}. Use an isolated worktree for the existing branch:

  git -C ${dir} worktree remove ${wt} --force 2>/dev/null || true
  git -C ${dir} fetch origin
  BRANCH=$(gh pr view ${pr.number} --repo ${pr.repo} --json headRefName -q ".headRefName")
  git -C ${dir} worktree add ${wt} $BRANCH
  cd ${wt}

Steps:
1. Locate each file/line mentioned and apply the fix
2. Run the relevant tests to confirm nothing broke
3. git commit -m "fix: address code review blockers — cycle ${pr._cycle || '?'}"
4. git push
5. git -C ${dir} worktree remove ${wt} --force

Do NOT create a new branch. Do NOT open a new PR. Just fix, commit and push to the existing branch.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        { label: `fix-${pr.subproject}`, phase: 'Review' })
    })
  return parallel(thunks)
}

let implResults = await runImplementers(null)
const failedFirst = subprojects.filter((_, i) => !implResults[i])
if (failedFirst.length > 0) {
  throw new Error(`Implementers failed: ${failedFirst.join(', ')}. Check agent logs and fix spec/tasks.`)
}
log('✅ First implementation round complete')

// ─── GATE 5 — QA with retry loop ─────────────────────────────────────────────────
phase('QA')

const QA_SCHEMA = {
  type: 'object',
  required: ['approved', 'gapsBySubproject'],
  properties: {
    approved:        { type: 'boolean' },
    summary:         { type: 'string' },
    gapsBySubproject: { type: 'object', additionalProperties: { type: 'string' } },
  },
}

let qaApproved = false
let qaAttempt = 0
const MAX_QA_RETRIES = 2

while (!qaApproved && qaAttempt < MAX_QA_RETRIES) {
  qaAttempt++
  log(`QA — attempt ${qaAttempt}/${MAX_QA_RETRIES}`)

  const qaResult = await agent(
    `Validate the feature delivery: ${specDir}/\n\nReport gaps per subproject in gapsBySubproject (keyed by subproject key). If approved, gapsBySubproject must be empty.`,
    { label: `qa-${qaAttempt}`, phase: 'QA', agentType: 'qa', schema: QA_SCHEMA }
  )

  if (!qaResult) { log('⚠️ qa returned nothing — aborting QA loop'); break }

  if (qaResult.approved) {
    qaApproved = true
    log('✅ QA approved!')
  } else if (qaAttempt < MAX_QA_RETRIES) {
    const gaps = qaResult.gapsBySubproject || {}
    const affectedSps = Object.keys(gaps).filter(sp => gaps[sp] && subprojects.includes(sp))
    log(`❌ QA rejected — relaunching implementers with gaps: ${affectedSps.join(', ')}`)
    await runImplementers(gaps)
  }
}

if (!qaApproved) {
  throw new Error(`QA rejected after ${qaAttempt} attempts. See ${specDir}/qa-report*.md and fix gaps manually.`)
}

// ─── GATE 5.5 — Local review (pre-PR) ──────────────────────────────────────────────
// Review and fix each branch BEFORE any PR exists. A push to a branch without a PR fires
// no `pull_request` workflow, so this whole review→fix loop costs ZERO CI. Only when the
// branches are clean do we open the PRs (GATE 6) — and the CI review then runs on code that
// already passes. The reviewer also runs the CI commands locally (parity), so the first CI
// run on the PR comes back green. Same engine as the `review-loop` workflow / `/sdd-review`.
phase('Local Review')
const BRANCH_OF = (sp) => `feature/${sp}-${featureName}`
const safe = (b) => b.replace(/[\/\\]/g, '-')

const LOCAL_REVIEW_SCHEMA = {
  type: 'object',
  required: ['subproject', 'hasBlockers', 'blockers'],
  properties: {
    subproject:  { type: 'string' },
    hasBlockers: { type: 'boolean' },
    blockers:    { type: 'array', items: { type: 'string' } },  // file + line + fix, or a CI failure
    ciPassed:    { type: 'boolean' },
  },
}

const runLocalFixers = async (blockersBySubproject, cycle) => {
  const affected = subprojects.filter(sp => blockersBySubproject[sp])
  return parallel(affected.map(sp => () => {
    const { dir, implementerDef: defPath } = SP[sp]
    const branch = BRANCH_OF(sp)
    const wt = `${WORKTREE_ROOT}/${sp}-${featureName}-localfix-${cycle}`
    return agent(`
Read ${defPath} for the code standards of subproject ${sp}.

Branch \`${branch}\` is implemented and pushed, but its PR does NOT exist yet.
Your only task is to FIX these blockers raised by the LOCAL (pre-PR) review:

${blockersBySubproject[sp]}

━━━ MANDATORY ISOLATION — git worktree ━━━
  git -C ${dir} worktree prune
  git -C ${dir} fetch origin
  git -C ${dir} worktree add ${wt} ${branch}
  cd ${wt}
(If ${wt} already exists with content, stop and report — it is unsaved work. Never --force it.)

1. Locate each file/line and apply the fix. Every behaviour change needs a test.
2. Run the repo's CI commands (lint/build/test) and make sure they pass.
3. git commit -m "fix: address local review blockers — cycle ${cycle}"
4. git push            (no PR exists → this push costs 0 CI)
5. git -C ${dir} worktree remove ${wt} --force

Do NOT create a branch. Do NOT open a PR.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
      { label: `local-fix-${sp}`, phase: 'Local Review' })
  }))
}

const MAX_LOCAL_REVIEW_CYCLES = 3
let localReviewClear = false

for (let cycle = 1; cycle <= MAX_LOCAL_REVIEW_CYCLES; cycle++) {
  log(`Local review — ${subprojects.length} branch(es), no PR yet (cycle ${cycle}/${MAX_LOCAL_REVIEW_CYCLES})`)

  const checks = await parallel(subprojects.map(sp => () => {
    const { dir } = SP[sp]
    const branch = BRANCH_OF(sp)
    return agent(`
You are the reviewer in LOCAL mode (pre-PR) for subproject ${sp}. Follow your agent definition,
in particular "Local mode — steps". There is NO PR: do not post anything anywhere.

  REPO_DIR     = ${dir}
  BRANCH       = ${branch}
  BASE_BRANCH  = ${PR_TARGET}
  worktreeRoot = ${WORKTREE_ROOT}   (CI-parity worktree: ${WORKTREE_ROOT}/${safe(branch)}-review-${cycle})

Review git -C ${dir} diff origin/${PR_TARGET}...${branch} with every rule of subproject ${sp}, run
the CI commands locally for parity (a failure is a blocker), and return the structured result with
subproject="${sp}". hasBlockers=true on ANY blocker or CI failure; each blocker with file, line, fix.
`, { label: `local-review-${sp}-${cycle}`, phase: 'Local Review', agentType: 'reviewer', schema: LOCAL_REVIEW_SCHEMA })
  }))

  const withBlockers = checks.filter(Boolean).filter(r => r.hasBlockers)
  if (withBlockers.length === 0) {
    localReviewClear = true
    log('✅ Local review clean — no branch has blockers. Opening the PRs.')
    break
  }

  withBlockers.forEach(r => {
    log(`❌ ${r.subproject}: ${r.blockers.length} blocker(s) in the local review`)
    r.blockers.forEach(b => log(`   • ${b}`))
  })

  if (cycle === MAX_LOCAL_REVIEW_CYCLES) {
    log(`⚠️ Max local review cycles (${MAX_LOCAL_REVIEW_CYCLES}) reached with blockers left — opening the PRs as drafts for human review.`)
    break
  }

  const blockersBySubproject = {}
  withBlockers.forEach(r => { blockersBySubproject[r.subproject] = r.blockers.join('\n') })
  await runLocalFixers(blockersBySubproject, cycle)
  log(`Fixes pushed (cycle ${cycle}) — 0 CI spent. Reviewing again...`)
}

// ─── GATE 6 — PRs ─────────────────────────────────────────────────────────────────
phase('PR')
log('Opening Pull Requests...')

const PR_SCHEMA = {
  type: 'object',
  required: ['url', 'number', 'repo', 'subproject'],
  properties: {
    url:        { type: 'string' },
    number:     { type: 'number' },
    repo:       { type: 'string' },
    subproject: { type: 'string' },
  },
}

const prOpenResults = await parallel(subprojects.map(sp => () =>
  agent(`
Open a DRAFT PR to ${PR_TARGET} with the ${sp} changes for the feature in ${specDir}/spec.md.

- Use "gh pr create --draft" from branch ${BRANCH_OF(sp)}. ALWAYS a draft: while in draft only the
  agentic review runs; the heavy CI runs once the PR is marked ready (GATE 7 does that when the
  review comes back without blockers)
- Title: feat(${sp}): <feature name>
- Body: link to ${specDir}/spec.md plus a change summary
- Target: ${PR_TARGET}

Return JSON: url (full PR URL), number (integer), repo ("owner/repo"), subproject ("${sp}").
  `, { label: `pr-${sp}`, phase: 'PR', schema: PR_SCHEMA })
))

const openedPRs = prOpenResults.filter(Boolean)
if (openedPRs.length === 0) throw new Error('No PR opened. Check branches were created and pushed.')
log(`✅ ${openedPRs.length}/${subprojects.length} PR(s) opened: ${openedPRs.map(p => p.url).join(', ')}`)

// ─── GATE 7 — CI review, then ready ────────────────────────────────────────────────
// The heavy review + fix work already happened in GATE 5.5 (locally, 0 CI). Here we confirm
// the CI reviewer agrees. While the PRs are drafts only the review runs on each push, so a
// fix round here is cheap; when a PR has no blockers, the agent marks it ready and the heavy
// CI runs ONCE. A blocker here means a rule the local review missed — worth a look.
phase('Review')

const MAX_REVIEW_CYCLES = 2
const REVIEW_CHECK_SCHEMA = {
  type: 'object',
  required: ['subproject', 'prNumber', 'hasBlockers', 'blockers'],
  properties: {
    subproject:  { type: 'string' },
    prNumber:    { type: 'number' },
    hasBlockers: { type: 'boolean' },
    blockers:    { type: 'array', items: { type: 'string' } },
    reviewState: { type: 'string' },
  },
}

let reviewAllClear = false

for (let cycle = 1; cycle <= MAX_REVIEW_CYCLES; cycle++) {
  log(`Review — waiting for reviewer on ${openedPRs.length} PR(s)... (cycle ${cycle}/${MAX_REVIEW_CYCLES})`)

  const reviewChecks = await parallel(openedPRs.map(pr => () =>
    agent(`
You are monitoring a DRAFT PR that was just opened or updated.

1. Wait for the checks to finish (in draft, only the agentic review runs):
   gh pr checks ${pr.number} --repo ${pr.repo} --watch
2. Read the bot review on the CURRENT head commit (an older review does not count):
   HEAD=$(gh pr view ${pr.number} --repo ${pr.repo} --json headRefOid -q .headRefOid)
   gh api repos/${pr.repo}/pulls/${pr.number}/reviews --paginate \
     --jq "[.[] | select(.commit_id == \"$HEAD\")] | last | .body"
   No review on HEAD yet → wait a minute and read again (up to 10 minutes).
3. Requires changes? (verdict "CHANGES REQUIRED", or blocker:true in the <!-- squad-review --> trailer,
   or [BLOCKER] entries in the text.) Extract each blocker (file, line, suggested fix).
4. If there are NO blockers, mark the PR ready so the heavy CI runs once:
   gh pr ready ${pr.number} --repo ${pr.repo}
   If there are blockers, do NOT mark it — it stays a draft for the fix.
5. Return the structured result.
    `, { label: `review-check-${pr.subproject}-${cycle}`, phase: 'Review', schema: REVIEW_CHECK_SCHEMA })
  ))

  const prsWithBlockers = reviewChecks.filter(Boolean).filter(r => r.hasBlockers)

  if (prsWithBlockers.length === 0) {
    reviewAllClear = true
    log('✅ No blockers on any PR — ready for manual approval')
    break
  }

  prsWithBlockers.forEach(r => {
    log(`❌ ${r.subproject} (PR #${r.prNumber}): ${r.blockers.length} blocker(s)`)
    r.blockers.forEach(b => log(`   • ${b}`))
  })

  if (cycle === MAX_REVIEW_CYCLES) {
    log(`⚠️ Max cycle (${MAX_REVIEW_CYCLES}) reached with blockers still present.`)
    break
  }

  const blockersBySubproject = {}
  prsWithBlockers.forEach(r => { blockersBySubproject[r.subproject] = r.blockers.join('\n') })

  const prsToFix = openedPRs
    .filter(pr => blockersBySubproject[pr.subproject])
    .map(pr => Object.assign({}, pr, { _cycle: cycle }))

  log(`Fixing blockers in: ${prsWithBlockers.map(r => r.subproject).join(', ')}`)
  await runFixers(blockersBySubproject, prsToFix)
  log(`Fixes pushed to the draft (cycle ${cycle}) — only the review re-runs. Waiting for it...`)
}

// ─── Final result ───────────────────────────────────────────────────────────────
log(reviewAllClear ? '✅ PRs marked ready — local review and CI review agree; heavy CI running once' : '⚠️ PRs still in draft with blockers — manual review needed')

return {
  feature:       preflight.featureTitle || specDir,
  subprojects,
  qaAttempts:    qaAttempt,
  localReviewClear,
  prs:           openedPRs.map(p => p.url),
  reviewAllClear,
  message: reviewAllClear
    ? `Local review cleared the blockers before any PR (0 CI in the loop); the CI review agreed and the PRs are ready. Approve manually to merge to ${PR_TARGET}.`
    : 'Blockers persisted after the max cycles. Check the PRs manually.',
}
