# Extending the squad — adding or porting your own agents

SpecOps ships a full squad (`discovery`, `architect`, `ui-designer`, `analyst`, `planner`,
`implementer`, `qa`, `reviewer`, `auditor`, the operational `investigator` and `guardian`, and the
board's `finance`, `growth`, `counsel` and `devils-advocate`). If you want
to add a new role — or bring an existing agent of your own into the same config-driven
pattern — this is the recipe.

## The naming taxonomy

Agents are **roles/personas** (a single noun describing *who*): `architect`, `planner`,
`reviewer`, `auditor`… Slash commands are the separate *what-you-do* namespace
(`/sdd-init`, `/sdd-run`). When you add an agent, give it a role name, not a phase name.

## The conversion recipe (per agent)

1. **Start from the canonical shape.** Copy the structure of [`agents/architect.md`](../agents/architect.md):
   frontmatter (`name`, `description`, `tools`, `model`, `memory`), then a mandatory
   "Step 0 — Load project context" block, then the body.
2. **Add Step 0 first.** It reads `.claude/project-profile.md` (stack, paths, subprojects,
   conventions, gates) and `.claude/constitution.md` (principles) before doing anything.
3. **Assume no stack.** Never assert a technology in the body. Wherever you'd write
   "we use X", write "the stack/datastore/test-framework the profile declares". Concrete
   technologies may appear only as clearly-labelled *examples* ("e.g. …") that apply when
   the profile's stack matches.
4. **No absolute paths.** Use profile fields: `repoRoot`, `specsDir`, `worktreeRoot`, and
   each subproject's `dir` / `prefix` / `implementerDef`.
5. **Keep the generic core.** Output formats, quality bars, gate definitions, and handoff
   steps are stack-neutral — write them once, plainly.
6. **Respond in the user's language at runtime** via the profile's `Primary language`
   field; keep the agent file itself in English so it's contributable.

## Where project-specific knowledge belongs

| Kind of knowledge | Home |
|---|---|
| Stack, paths, prefixes, conventions, gates | `project-profile.md` |
| Product vision, principles, non-negotiables / "absolutes" | `constitution.md` |
| Observability / analytics / alerting / deploy targets | profile `## Operations` |
| How much to automate in CI (+ cost levers) | profile `## CI / Automation` |

A reviewer, for example, enforces the constitution's "absolutes" + the profile's
per-subproject idioms — it carries no hardcoded rules of its own. Operational agents
(`investigator`, `guardian`) discover connected integrations (logs, analytics, Slack…)
at runtime and carry **no `mcpServers:` frontmatter**, so the plugin stays vendor-neutral.

## Wiring an agent into the pipeline

The deterministic `feature-pipeline` workflow calls agents by `agentType` (`architect`,
`planner`, `qa`). If you add a pipeline stage, call your new agent the same way and give
it a phase in the workflow's `meta`. On-demand agents get their own slash command (a verb,
like `/sdd-board` for the board seats) so people can find and run them.

## Checklist — where a role must appear

A role is only part of the squad when it shows up everywhere a reader or the orchestrator
looks for it. When you add or rename an agent, update all of these:

| Where | What |
|---|---|
| `agents/<name>.md` | frontmatter `name` = file name, `description`, `tools`, `model`; a **Step 0** that loads `.claude/project-profile.md` |
| an entry point | a workflow (`agentType: '<name>'`) or a command in `commands/` that invokes it |
| `README.md` | the role in the status list (and any "the N roles" count) |
| `docs/methodology.md` | the squad / operational / board tables |
| `assets/hero.svg` | a chip in the pipeline, ON DEMAND or BOARD row |
| `assets/structure.svg` | the `agents/` group and the "N agents" footer |

New command? It goes in `README.md` and in the `commands/` line of `assets/structure.svg`.
New workflow? Its `meta.name` = file name, and it is listed under `workflows/` in the map.

Then run the check — CI runs it on every push and PR:

```
node scripts/check-consistency.mjs
node --test scripts/check-consistency.test.mjs
```

It also catches broken relative links and leaked origin-project names or local paths. An
agent that genuinely has no entry point yet goes in `KNOWN_GAPS` (in the script) with a
reason; the check fails once it gets wired and is still listed, so the list stays honest.

## Validating genericity

The litmus test: configure SpecOps in a repo with a **different stack** than you developed
against, run `/sdd-init`, and take one feature end-to-end. If any agent assumes a specific
technology, you missed a hardcoded line — grep for the telltales of *your* original stack
across `agents/` and `workflows/`. A clean run = zero stack assumptions outside `examples/`.
