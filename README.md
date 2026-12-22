# SpecOps

<p align="center">
  <img src="assets/hero.svg" alt="SpecOps — an autonomous squad of AI engineers: discovery → architect → ui-designer (for UI features) → analyst → planner → implementer ×N → qa → reviewer → merged PR, with an automatic QA and review loop and a measurement loop from the shipped PR back to discovery; plus on-demand operational roles and a board (finance, growth, counsel, devil's advocate) that turns real numbers into at most 3 decisions for the product owner" width="900">
</p>

> **An autonomous squad of AI engineers — from spec to merged PR.**
>
> A **stack-agnostic, multi-agent spec-driven development pipeline** for [Claude Code](https://claude.com/claude-code).
> Not just sequential slash-commands — a real orchestrated squad with parallel
> implementation, verifiable quality gates, a QA retry loop, an automated PR-review
> loop, and persistent per-agent memory.

Everything that is project-specific — your stack, paths, naming, branches, gates —
lives in **one file**: [`.claude/project-profile.md`](templates/project-profile.template.md).
The agents and the orchestrator read it at runtime. Point it at a Flutter+Firebase
monorepo or a single Go service; the pipeline doesn't change.

## Why this exists

Most spec-driven setups are a chain of prompts you run by hand. This one adds the
parts that make it hold up on real teams:

| Capability | What it does |
|---|---|
| **Parallel implementers** | One agent per subproject, isolated in its own git worktree — no staging-area collisions. |
| **Verifiable gates** | Each phase has a pass/fail gate (spec sections present, tasks detected, QA approved) — not self-assigned scores. |
| **QA retry loop** | `qa` traces every business rule in the spec to its implementation + test. Gaps bounce back to only the affected implementer. |
| **Review before the PR** | The `reviewer` runs locally on each branch (with CI parity) and blockers are fixed before any PR exists — zero CI cost. PRs then open as **drafts**: only the review runs until it's clean, the heavy CI runs once. `/sdd-review` does the same for any branch. |
| **Per-agent memory** | Each agent accumulates project-specific lessons across sessions via a sync hook. |
| **Config-driven** | Zero stack assumptions in the agents. One profile file drives everything. |

## Install

### As a Claude Code plugin

```
/plugin marketplace add gustavobaptista/specops
/plugin install specops
```

Then, inside your target repo:

```
/sdd-init
```

This interviews you, detects your stack, and writes `.claude/project-profile.md`
and `.claude/constitution.md`.

### As a template (the in-repo pieces)

Some pieces must live inside your repo (constitution, profile, CI). Use this repo
as a GitHub template, or copy from [`templates/`](templates/):

- [`templates/project-profile.template.md`](templates/project-profile.template.md) → `.claude/project-profile.md`
- [`templates/constitution.template.md`](templates/constitution.template.md) → `.claude/constitution.md`
- [`templates/ci/`](templates/ci/) → `.github/workflows/`

## Run a feature — three ways

The slash commands are a convenience, **not a requirement**. The squad is just a set of
agents reading a shared profile; you can drive them however you like. Pick by how much
control vs. automation you want:

### 1. Conversational (most independent)
Just describe what you want, in your own words:

> "Spec out a wishlist feature, then build it across backend and app."

Claude reads the profile and invokes the individual agents (`architect`,
`planner`, the implementers…) as needed. No command, no fixed flow — full
flexibility, and you can redirect at any step.

### 2. Dynamic orchestration — `/sdd-run <slug | description>`
A **model-driven** orchestrator: it inspects the feature's current state and *decides*
the control flow — skips discovery if a brief exists, runs one implementer if only one
subproject is affected, loops QA while it's making progress, asks you at real forks.
Adaptive, good for irregular or exploratory features.

### 3. Deterministic workflow — `/sdd-feature <slug>`
Launches the `feature-pipeline` script: fixed gates, bounded retry loops (QA ≤2,
local review ≤3, PR review ≤2), **resumable after a crash**, reproducible. Best for regular features,
hands-off runs, and CI. Under the hood it's
`Workflow({ name: 'feature-pipeline', args: { specDir } })` — the command just resolves
the slug so you never hand-write that call.

> **Deterministic vs. dynamic:** the script trades adaptability for predictability and
> resumability; the orchestrator trades reproducibility for the ability to react to
> intermediate results. Same agents, same gates — different driver. See
> [`docs/methodology.md`](docs/methodology.md#deterministic-vs-dynamic).

All three start from `/discovery` (optional — generates the `brief.md`) and end
at merged-ready PRs, stopping only for the final human approval.

## How it's organized

<p align="center">
  <img src="assets/structure.svg" alt="SpecOps repository map: agents/ (the fifteen roles), workflows/ (the orchestrator), commands/, templates/ with the single project-profile.md that drives everything, hooks/, examples/acme-saas/, and docs/" width="900">
</p>

See [`docs/methodology.md`](docs/methodology.md) for the philosophy and
[`docs/anatomy-of-an-agent.md`](docs/anatomy-of-an-agent.md) for how to write your own.

## Status

`v0.1.0`. The full squad is ported and config-driven — each agent reads the project
profile at runtime and assumes no stack:

- **Build pipeline:** `discovery` → `architect` → `ui-designer` *(UI features)* → `analyst` → `planner` → `implementer` → `qa` → `reviewer`, orchestrated by the `feature-pipeline` workflow.
- **Measurement loop:** every feature ships with an `analytics-spec.md` (hypothesis, metrics, events, readout date); on that date the `analyst` reads the result read-only and feeds the next `discovery`. Project-level metrics tree and tracking plan templates live in `templates/`.
- **Operational roles** (on demand): `auditor` (security), `investigator` (incident root-cause, read-only), `guardian` (deploy watch + auto-rollback).
- **The board** (`/sdd-board`, weekly or on demand): `finance`, `growth` and `counsel` write independent opinions from one shared dossier of real numbers, the `devils-advocate` attacks them, and the chair hands the PO **at most 3 yes/no decisions** — each with a cost and a check date. Read-only by design. See the [example minutes](examples/acme-saas/board-minutes-example.md).
- **Local review loop:** `/sdd-review` (and the pipeline's pre-PR gate) reviews a branch's local commits with CI parity and fixes blockers before the push — zero CI cost.
- **CI automation** (opt-in, tiered): run the `reviewer` (and optionally a capture + auto-fix loop) in GitHub Actions. Default level `review`, with **draft = review phase**: drafts get only the review, the heavy CI runs once the PR is ready. See [`docs/ci-setup.md`](docs/ci-setup.md).

Still to add: broader real-world testing across stacks.

## Contributing

Adding or porting a role? Follow [`docs/porting-guide.md`](docs/porting-guide.md) — its
checklist lists every place a role must appear. `node scripts/check-consistency.mjs` (run
in CI on every push) fails when one is missing, when a link breaks, or when a workflow
references an agent that doesn't exist.

## License

MIT — see [LICENSE](LICENSE).
