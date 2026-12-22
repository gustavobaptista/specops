---
description: Review a branch locally BEFORE you push or open the PR — the reviewer in Local mode plus CI parity, fixing blockers on the branch until it is clean. Zero CI cost; leaves the branch ready for one single push.
argument-hint: <subproject> [branch] [--review-only] [--push]
---

Run the **local review loop** on a branch. The `reviewer` reviews the branch's local
commits with the same rules it uses on PRs, runs the repo's CI commands locally (parity),
and the subproject's implementer fixes every blocker with a local commit — up to 3 cycles.
Nothing is posted anywhere and, unless you pass `--push`, nothing is pushed.

Arguments: `$ARGUMENTS`

## Step 1 — Resolve the arguments

Read `.claude/project-profile.md`.

- **subproject** — the first argument, a subproject key from the profile. If it is missing
  and the repo has a single subproject, use it. If it is missing in a monorepo, infer it from
  the current branch name (`feature/<subproject>-…`) or the directory you are in; if still
  ambiguous, ask.
- **branch** — the second argument, or the branch currently checked out.
- `--review-only` → one pass, no fixes. `--push` → push once at the end, only if clean.

## Step 2 — Launch the workflow

```
Workflow({ name: 'review-loop', args: { subproject, branch, reviewOnly, push } })
```

Pass `args` in exactly that shape. Omit `branch` to use the checked-out branch.

If the Workflow tool is not available, do the same loop by hand: call the `reviewer` agent in
**Local mode** (`REPO_DIR`, `BRANCH`, `BASE_BRANCH` = the profile's PR target), fix its blockers
following the subproject's implementer definition (local commits only), and repeat until clean
or 3 cycles.

## Step 3 — Report

Relay the result in a few lines: cycles run, blockers fixed, suggestions left, whether the
branch is clean, and the next step:
- no PR yet → push and open it **as a draft** (`gh pr create --draft`); mark it ready
  (`gh pr ready`) once the CI review comes back without blockers;
- PR already open → one push triggers one review round.

## When to use it

Before **every** push to a branch with an open PR, and before opening any PR. The deterministic
pipeline (`/sdd-feature`) already runs this loop as its pre-PR gate; use `/sdd-review` for
hand-written changes, follow-up fixes, and anything outside the pipeline.
