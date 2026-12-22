export const meta = {
  name: 'review-loop',
  description: 'Local review loop on a branch BEFORE the push / PR: review the local commits + CI parity + fix, until zero blockers. Does not push by default (leaves the branch ready for one single push).',
  phases: [
    { title: 'Profile',   detail: 'Read project-profile.md → resolve the subproject dir, implementer, base branch' },
    { title: 'Preflight', detail: 'Resolve branch, check clean tree, measure the local diff, detect an open PR' },
    { title: 'Review',    detail: 'reviewer in Local mode: project rules + CI parity' },
    { title: 'Fix',       detail: 'Fix blockers on the branch (local commit, NO push)' },
  ],
}

// ─── Input ───────────────────────────────────────────────────────────────────
// Workflow({ name: 'review-loop', args: { subproject: 'api', branch: 'feature/api-x' } })
//
//   subproject  (required) — a subproject key from the profile (e.g. 'api', 'web')
//   branch      (optional) — branch name; omitted = the branch currently checked out
//   base        (optional) — comparison base, without origin/ (default: the profile's PR target)
//   dir         (optional) — alternative checkout of the repo (e.g. a worktree); default = profile dir
//   reviewOnly  (optional) — true = one review pass, no fixes (default false)
//   maxCycles   (optional) — max review→fix cycles (default 3)
//   push        (optional) — true = ONE push of the branch at the end, only if clean (default false)
//
// WHY IT DOES NOT PUSH INSIDE THE LOOP: once a PR exists, every push fires
// `pull_request: synchronize` (the reviewer and, on ready PRs, the heavy CI). So the loop
// reviews and fixes the LOCAL commits and leaves the branch ready for ONE push — saving CI
// rounds both before the PR exists and on follow-ups to an open PR.

const sp         = args && args.subproject
const reviewOnly = !!(args && args.reviewOnly)
const doPush     = !!(args && args.push)
const MAX_CYCLES = (args && args.maxCycles) || 3
const branchArg  = (args && args.branch) || null

// `subproject` is REQUIRED and has no default: this workflow commits (and may push), and a
// silent fallback would apply fixes to the wrong repository.
if (!sp) {
  throw new Error(
    "Pass args.subproject — a subproject key from .claude/project-profile.md. " +
    "Example: Workflow({ name: 'review-loop', args: { subproject: 'api', branch: 'feature/api-x' } })"
  )
}

// ─── Profile ─────────────────────────────────────────────────────────────────
phase('Profile')
const PROFILE_SCHEMA = {
  type: 'object',
  required: ['worktreeRoot', 'prTarget', 'subprojects'],
  properties: {
    worktreeRoot: { type: 'string' },
    prTarget:     { type: 'string' },   // the branch PRs target (GitFlow), e.g. "develop"
    subprojects: {
      type: 'array',
      items: {
        type: 'object',
        required: ['key', 'dir', 'implementerDef'],
        properties: {
          key:            { type: 'string' },
          dir:            { type: 'string' },
          implementerDef: { type: 'string' },
        },
      },
    },
  },
}
const profile = await agent(`
Read .claude/project-profile.md and return its configuration as JSON: worktreeRoot, prTarget
(the branch the profile says PRs always target), and the subprojects table (key, absolute dir,
absolute implementer-def path).
`, { label: 'read-profile', phase: 'Profile', schema: PROFILE_SCHEMA, model: 'sonnet' })

if (!profile) throw new Error('Could not read .claude/project-profile.md. Run /sdd-init first.')
const SP = Object.fromEntries(profile.subprojects.map(s => [s.key, s]))
if (!SP[sp]) {
  throw new Error(`Unknown subproject "${sp}". Profile subprojects: ${Object.keys(SP).join(', ')}`)
}

const base          = (args && args.base) || profile.prTarget || 'develop'
const dir           = (args && args.dir) || SP[sp].dir
const defPath       = SP[sp].implementerDef
const WORKTREE_ROOT = profile.worktreeRoot
// worktree path WITHOUT slashes (branch names have '/') so directories don't nest
const safe = (b) => b.replace(/[\/\\]/g, '-')

log(`Review loop: ${sp} (base ${base})${reviewOnly ? ' — review only' : ''}${doPush ? ' — push at the end' : ' — no push'}`)

// ─── Preflight ───────────────────────────────────────────────────────────────
// Resolve the branch, measure the LOCAL commits' diff vs. the base and detect an open PR.
// Pushes nothing. Uncommitted changes abort: the review covers the COMMITTED state.
phase('Preflight')
const PREFLIGHT_SCHEMA = {
  type: 'object',
  required: ['branch', 'branchExists', 'cleanWorktree', 'changedFiles'],
  properties: {
    branch:        { type: 'string' },
    branchExists:  { type: 'boolean' },
    cleanWorktree: { type: 'boolean' },
    dirtyFiles:    { type: 'array', items: { type: 'string' } },
    changedFiles:  { type: 'number' },
    unpushed:      { type: 'number' },
    prOpen:        { type: 'boolean' },
    prNumber:      { type: 'number' },
    prUrl:         { type: 'string' },
    prDraft:       { type: 'boolean' },
  },
}

const preflight = await agent(`
Prepare a local review of subproject ${sp} in the repository ${dir}. Do NOT push, do NOT open a PR.

1. git -C ${dir} fetch origin   (read-only)
2. Target branch: ${branchArg
     ? `"${branchArg}"`
     : `the branch CURRENTLY checked out — get it with: git -C ${dir} rev-parse --abbrev-ref HEAD`}
   Confirm it exists (git -C ${dir} rev-parse --verify <branch>); otherwise branchExists=false.
3. Clean working tree? git -C ${dir} status --porcelain
   Any line → cleanWorktree=false and list the files in dirtyFiles. Otherwise cleanWorktree=true.
4. LOCAL commits' diff vs. the base: git -C ${dir} diff --name-only origin/${base}...<branch> → count → changedFiles.
5. Unpushed local commits: git -C ${dir} rev-list --count origin/<branch>..<branch> (no remote branch = all) → unpushed.
6. Open PR for this branch? cd ${dir} && gh pr list --head <branch> --state open --json number,url,isDraft
   If so: prOpen=true, prNumber, prUrl, prDraft. Otherwise prOpen=false.

Return JSON.
`, { label: 'preflight', phase: 'Preflight', schema: PREFLIGHT_SCHEMA, model: 'sonnet' })

if (!preflight || !preflight.branchExists) {
  throw new Error(`Branch not found in ${dir}. Check the branch name.`)
}
const branch = preflight.branch

if (!preflight.cleanWorktree) {
  const files = preflight.dirtyFiles || []
  throw new Error(
    `${dir} has UNCOMMITTED changes (${files.slice(0, 10).join(', ')}${files.length > 10 ? ', ...' : ''}).\n` +
    'The review loop reviews the COMMITTED state. Commit or stash, then run again.'
  )
}

if (preflight.prOpen) {
  log(`PR #${preflight.prNumber} is already open (${preflight.prUrl})${preflight.prDraft ? ' — draft' : ''}.`)
  log('The loop reviews and fixes LOCALLY (0 Actions); only the final push triggers one CI round.')
} else {
  log('No open PR for this branch — pushing it costs 0 Actions.')
}

if (!preflight.changedFiles) {
  log(`Nothing to review: ${branch} has no committed diff vs ${base}.`)
  return { subproject: sp, branch, base, changedFiles: 0, reviewClear: true, message: 'No committed diff — nothing to review.' }
}
log(`${branch}: ${preflight.changedFiles} file(s) in the local diff vs ${base}; ${preflight.unpushed || 0} unpushed commit(s)`)

// ─── Engine: review (Local mode) + fix ───────────────────────────────────────
const REVIEW_SCHEMA = {
  type: 'object',
  required: ['hasBlockers', 'blockers'],
  properties: {
    hasBlockers: { type: 'boolean' },
    blockers:    { type: 'array', items: { type: 'string' } },  // file + line + fix, or a CI failure
    suggestions: { type: 'array', items: { type: 'string' } },
    ciPassed:    { type: 'boolean' },
    summary:     { type: 'string' },
  },
}

const reviewOnce = (cycle) => agent(`
You are the reviewer in LOCAL mode (pre-push) for subproject ${sp}. Follow your agent
definition, in particular "Local mode — steps".

  REPO_DIR     = ${dir}
  BRANCH       = ${branch}   (the LOCAL branch, not origin/ — it may hold unpushed commits)
  BASE_BRANCH  = ${base}
  worktreeRoot = ${WORKTREE_ROOT}   (CI-parity worktree: ${WORKTREE_ROOT}/${safe(branch)}-review-${cycle})

Review the diff git -C ${dir} diff origin/${base}...${branch} with every rule of subproject ${sp}
(constitution non-negotiables, required idioms, programmatic bugs, tests). A missing TEST is
never "cosmetic". Run the CI commands locally for parity; any failure is a blocker.
Do NOT post anything and do NOT push. Return the structured result; hasBlockers=true if there is
ANY blocker or CI failure, each blocker with file, line and fix.
`, { label: `review-${sp}-${cycle}`, phase: 'Review', agentType: 'reviewer', schema: REVIEW_SCHEMA })

const fixOnce = (blockers, cycle) => {
  const wt = `${WORKTREE_ROOT}/${safe(branch)}-fix-${cycle}`
  return agent(`
Read ${defPath} for the code standards of subproject ${sp}.

Branch \`${branch}\` has local commits. Fix the blockers below, raised by the local review.
Do NOT push and do NOT open a PR — leave the fixes COMMITTED locally on the branch.

${blockers}

━━━ ISOLATION — git worktree ━━━
  git -C ${dir} worktree prune
  git -C ${dir} worktree add ${wt} ${branch}
  cd ${wt}
If "worktree add" fails with "already checked out" (the branch is checked out in ${dir}), work
directly in ${dir} — its tree is clean (guaranteed by the Preflight). If ${wt} already exists
with content, stop and report: it is someone's unsaved work.

1. Locate each file/line and apply the fix. Every behaviour change needs a test.
2. Run the repo's CI commands and make sure they pass.
3. git commit -m "fix: address local review blockers — cycle ${cycle}"
4. If you used the worktree: git -C ${dir} worktree remove ${wt} --force

Do NOT push. Do NOT create a branch. Do NOT open a PR.
`, { label: `fix-${sp}-${cycle}`, phase: 'Fix' })
}

// ─── Loop ────────────────────────────────────────────────────────────────────
phase('Review')
let reviewClear = false
const history = []

for (let cycle = 1; cycle <= MAX_CYCLES; cycle++) {
  log(`Local review — cycle ${cycle}/${MAX_CYCLES} (branch ${branch}, no push)`)
  const r = await reviewOnce(cycle)
  if (!r) { log('⚠️ reviewer returned nothing — stopping the loop'); break }
  history.push({ cycle, blockers: (r.blockers || []).length, suggestions: (r.suggestions || []).length, ciPassed: r.ciPassed })

  if (!r.hasBlockers) {
    reviewClear = true
    log(`✅ No blockers in cycle ${cycle}.`)
    if (r.suggestions && r.suggestions.length) log(`   ${r.suggestions.length} non-blocking suggestion(s) — review them before the push.`)
    break
  }

  log(`❌ ${r.blockers.length} blocker(s):`)
  r.blockers.forEach(b => log(`   • ${b}`))
  if (reviewOnly) { log('Review-only mode — not fixing.'); break }
  if (cycle === MAX_CYCLES) { log(`⚠️ Max cycles (${MAX_CYCLES}) reached with blockers left.`); break }

  phase('Fix')
  await fixOnce(r.blockers.join('\n'), cycle)
  log(`Fixes committed (cycle ${cycle}) — reviewing again...`)
  phase('Review')
}

// ─── Final push (optional, once) ─────────────────────────────────────────────
let pushed = false
if (doPush && !reviewOnly) {
  if (!reviewClear) {
    log('Final push SKIPPED: blockers remain — no point pushing code CI would fail.')
  } else {
    const res = await agent(
      `Push branch ${branch} of ${dir} ONCE: git -C ${dir} push -u origin ${branch}. Do NOT force, do NOT open a PR. Report whether it worked.`,
      { label: 'push', phase: 'Fix', model: 'sonnet' }
    )
    pushed = !!res
    log(pushed ? '✅ Pushed.' : '⚠️ Push not confirmed — check manually.')
  }
}

const message = reviewClear
  ? (pushed
      ? `✅ ${branch} has no blockers and was pushed${preflight.prOpen ? ` (one review round on PR #${preflight.prNumber})` : ''}.`
      : `✅ ${branch} has no blockers — ready for ONE push (${preflight.unpushed || 0} local commit(s) waiting).`)
  : reviewOnly
    ? '⚠️ Blockers found (review only, not fixed). See the log.'
    : `⚠️ Blockers remain after ${MAX_CYCLES} cycles. Fix manually or rerun with a higher maxCycles. Nothing was pushed.`
log(message)

return {
  subproject: sp, branch, base, reviewOnly,
  prOpen: !!preflight.prOpen, prNumber: preflight.prNumber,
  cyclesRun: history.length, history, reviewClear, pushed, message,
}
