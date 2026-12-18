# <Project> board — Charter

> **Status:** v1 (<YYYY-MM-DD>). Advisory board of AI agents that follows the business and recommends
> decisions to the product owner (PO). Pattern: a panel of specialists with fixed roles, a devil's
> advocate, and a chair who synthesizes.

## 1. Purpose

Every cycle, look at the real numbers and hand the PO **at most three yes/no decisions**, each with its
reason, cost and risk. The board executes nothing on its own (autonomy level 0).

## 2. Composition

| Seat | Agent | The question it answers |
|---|---|---|
| Chair | `/sdd-board` (main session) | Builds the dossier, runs the meeting, writes the minutes |
| Finance | `finance` | How do we reach revenue sooner and keep cost under control? |
| Growth | `growth` | Is usage growing? Which options close the gap to the goal? |
| Counsel | `counsel` | Does anything that changed expose us legally or on a platform? |
| Devil's advocate | `devils-advocate` | Why could the recommendations above be wrong? |

New seats (product, community, operations…) are added by a PO decision recorded in
[`decisions.md`](decisions.md).

## 3. The meeting

1. **Dossier** — the chair collects the facts once (`minutes/YYYY-MM-DD/dossier.md`). Every seat reads
   the same dossier: facts are shared, opinions are each seat's own.
2. **Opinions** — finance, growth and counsel write in parallel, without seeing each other.
3. **Devil's advocate** — attacks every recommendation.
4. **Minutes** — the chair weighs everything and writes `minutes.md`: situation in 5 lines, up to 3
   decisions, what was discarded and why, follow-up on previous decisions.

## 4. Non-negotiable rules

1. **Production data only** (unless a cost line is explicitly account-wide; the profile says which).
2. **Read-only.** No seat publishes, posts, sends messages, spends money or changes production data.
   Drafts stay in the meeting folder until the PO approves them.
3. **A small sample is not a signal.** Below `<N>` monthly active users, a period-to-period change is
   noise until proven otherwise. "Do nothing" is a valid and frequent recommendation.
4. **Every number has a source** (query, file, date). Estimates are marked as assumptions.
5. **Respect the constitution and the brand.**
6. **Counsel is triage.** The board flags risk; actual legal advice comes from a lawyer.
7. **Cost before proposal.** Any recommendation that spends money says how much per month.
8. **AI is labeled as AI.** Wherever the board posts, each seat is identified as an AI agent.

## 5. Data sources

Listed in `.claude/project-profile.md` → **Board**. The board records a missing source as a gap instead
of inventing a number.

## 6. Autonomy

| Level | What the board may do | How it gets there |
|---|---|---|
| 0 | Read and recommend | default |
| 1 | Prepare ready-to-publish drafts | `<e.g. 4 cycles of useful minutes>` |
| 2 | Execute low-risk, pre-approved actions | PO decision per area, in `decisions.md` |

Every accepted decision has a check date. The next minutes say whether it worked — that is how the
board earns (or loses) autonomy.

## 7. Cadence and channel

- Cadence: `<e.g. weekly, Monday 9am>` — or on demand with `/sdd-board`.
- Channel: `<e.g. files only | a private chat channel>`. No other external channel is authorized.
