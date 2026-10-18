# SpecOps README Visuals — UI Spec
**Date:** 2026-07-04
**Assets:** [`../../assets/hero.svg`](../../assets/hero.svg) · [`../../assets/structure.svg`](../../assets/structure.svg)
**Embedded in:** [`../../README.md`](../../README.md) (hero at top; structure under "How it's organized")
**Surfaces:** two static SVG cards, `viewBox 1200×600` (2:1), rendered at `width="900"` in README, and reused as GitHub social-preview / LinkedIn card.
**Revision 2026-10-18 — `analyst` role + measurement loop.** Adds the 11th agent (`analyst`, between `ui-designer` and `planner`) to both images, and a secondary **measurement loop** to the hero (merged PR → shipped → analyst READOUT on the readout date → next `discovery`). Revised sections are marked **(rev. 2026-10-18)**; where a revised value conflicts with an older one, the revised value wins.
**Design-system source:** this repo has no `.claude/project-profile.md` and no repo-level constitution (only `templates/constitution.template.md`, which is for adopters, not for this repo). The design system is therefore **the token table below + the shipped `assets/*.svg`** (source #3 "existing theme/token files" of the ui-designer's priority order). No new tokens are introduced by this revision.

This is a design **contract**, not code. It fixes hierarchy, grid, type scale, and a prioritized change list so an implementer places every element deterministically and QA can verify pass/fail.

---

## Design tokens (source of truth)

Do not introduce a color or font outside this table. Max **2 color ramps**: a neutral gray ramp (backgrounds/text/borders) and one blue accent; **green is a single semantic spot color** (success/highlight only), not a ramp.

| Token | Value | Use |
|---|---|---|
| `bg` | `#0D1117` | card background (self-contained, theme-proof) |
| `surface` | `#161B22` | chip / node fill |
| `surface-alt` | `#11161F` | operational chips, parallel-stack ghosts (one step darker than surface) |
| `border` | `#30363D` | card + chip borders |
| `rule` | `#21262D` | footer hairline |
| `text` | `#E6EDF3` | primary labels, wordmark |
| `secondary-text` | `#C9D1D9` | chip node titles in tree, operational chip text |
| `muted` | `#8B949E` | tagline, subtitles, annotations, section labels |
| `accent` | `#58A6FF` | flow: connectors, wordmark "Ops", active node, dir names |
| `success` | `#3FB950` | terminal `✓ PR`, the one highlighted config line |
| `success-bg` | `#102A1B` / `#10261A` | success fills (highlight band, terminal chip) |
| `success-border` | `#1F6F3F` | success outline |
| `mono-tag` | `#79C0FF` | artifact tags under pipeline chips (`brief.md`, etc.) |
| `tree-connector` | `#484F58` | tree glyphs `├── │ └──`; **(rev. 2026-10-18)** also the hero's measurement-loop stroke + its arrowhead (decorative graphic only — never text) |

**(rev. 2026-10-18) Off-token cleanup:** the shipped hero uses `#131922` for the middle ghost card, which is not in this table. Replace it with `surface-alt` `#11161F` (both ghosts `surface-alt`; the `border` stroke already separates them). Zero one-off colors.

**Type families:** sans = `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` (labels); mono = `ui-monospace, SFMono-Regular, Menlo, monospace` (paths, artifacts, code, URLs).

---

# Image 1 — hero.svg

**Objective (1 line):** in ~2s a developer grasps *this is an orchestrated squad that carries a feature from spec to a merged PR, with parallelism, gates and loops* — and, on a second look, *that shipped work gets measured and feeds the next discovery.*

## 1. Visual hierarchy (reading order) — (rev. 2026-10-18)

1. **Wordmark `SpecOps`** — largest element (52px, 800). Blue "Ops" is the single accent anchor top-left. Establishes brand instantly.
2. **The pipeline row** — **8 role chips + the `✓ PR` terminal** on one baseline, connected by blue arrows. The eye rides left→right along the arrow flow; the **green terminal is the payoff** and the second-strongest point on the canvas. `analyst` is an ordinary chip (4th, between `ui-designer` and `planner`) — no special border, no color: it is a peer role, not a feature of the image.
3. **The `implementer ×N` node** — the only accent-bordered chip + its stacked "ghost" cards behind it. This is the one node that must read as *different* (parallel), so it earns emphasis mid-row.
4. **The QA/review loop arc + its label** — dashed `muted`, deliberately below the flow; reads as "there's an automatic feedback loop" without competing with the main line.
5. **The measurement loop** (NEW) — a thin, dotted, `tree-connector`-gray return path that leaves the bottom of `✓ PR`, runs left along a lane below the QA loop, and climbs back into the bottom of `discovery`. Label `shipped → analyst readout → next discovery`. It is the **dimmest connector on the canvas** (thinner, darker, dotted vs dashed, smaller label than the QA loop): it must read as "and then it closes the loop", never as a second pipeline. The one primary flow remains the blue left→right row.
6. **`ON DEMAND` operational row** — muted, smaller, clearly a secondary tier of roles. Unchanged (the analyst's on-demand READOUT mode is carried by the measurement loop, not by a 4th chip — see change #12).
7. **Footer** (tagline right, url left) — quietest; reference/metadata only.

Enforcement: size (52 → 15 → 13 → 12), weight (800 → 600 → 400), color (accent/text for the spine; `muted` for the QA loop; `tree-connector` for the measurement loop stroke), and stroke (blue 2px solid → muted 2px dashed → gray 1.5px dotted).

## 2. Layout & spacing tokens

Canvas `1200×600`. **Content margin = 60px** (left/right); nothing crosses `x<60` or `x>1140`.

**Card:** `rect x6 y6 w1188 h588 rx18`, `stroke border 1.5`.

**Header band:**
- Wordmark baseline `y=84`, `x=60`.
- Tagline baseline `y=116`, `x=60` (align exactly to wordmark left — see change #1).

**PIPELINE section label:** dot `cx64 cy198`, text baseline `y=203 x=78` (as shipped after change #2).

**Pipeline row (the spine) — (rev. 2026-10-18, supersedes the 7-node grid):**
- Usable width `x60→x1140` = 1080px = 8 chips × 106 + 8 gaps × 20 + terminal 72.
- Chip box: `w106 h72 rx12`, top `y=232`, so chip vertical center `= 268` (the **row baseline** for connectors).
- Chip left x / center x (pitch **126px** = 106 chip + 20 gap):

| # | Chip | left x | center x | Title | Subtitle | Artifact tag |
|---|---|---|---|---|---|---|
| 1 | discovery | 60 | 113 | `discovery` | `the "why"` | `brief.md` |
| 2 | architect | 186 | 239 | `architect` | `the design` | `spec.md` |
| 3 | ui-designer | 312 | 365 | `ui-designer` | `if UI` | `ui-spec.md` |
| 4 | **analyst (NEW)** | 438 | 491 | `analyst` | `the metric` | `analytics-spec.md` |
| 5 | planner | 564 | 617 | `planner` | `atomic tasks` | `tasks.md` |
| 6 | implementer | 690 | 743 | `implementer` | `×N · parallel` | `code · tests` |
| 7 | qa | 816 | 869 | `qa` | `the gate` | `rules · events ✓` (was `rules ✓`; qa now also gates planned events) |
| 8 | reviewer | 942 | 995 | `reviewer` | `blockers` | `PR review` |
| — | terminal | 1068 (w72) | 1104 | `✓ PR` | — | — |

- Connectors: blue (`accent`) 2px lines on `y=268`, one per 20px gap, `x1` = chip right +3, `x2` = next chip left −3, `marker-end="url(#arr)"`. Exact pairs: `169→183, 295→309, 421→435, 547→561, 673→687, 799→813, 925→939, 1051→1065`. All 8 identical length (14px) — the old longer last connector goes away.
- Terminal `✓ PR`: `x1068 y232 w72 h72 rx12`, fill `success-bg #10261A`, stroke `success`; text centered `x1104 y275`, 18/700 `success`. (Narrowed 90→72 to buy the 9th node; `✓ PR` ≈ 42px wide still has ≥15px padding.)
- Chip title baseline `y=263`, subtitle `y=283`, artifact tag baseline `y=329` (as shipped). Title size drops 16→**15** (see Type scale) so `ui-designer` / `implementer` keep ≥6px inner padding in a 106px box.
- Artifact tags are centered on chip center; adjacent tags must keep **≥12px** horizontal clearance. Worst case is `analytics-spec.md` (17 mono chars × ~7.8px ≈ 133px, spans ≈ `425→558`) vs `ui-spec.md` (ends ≈ `404`) and `tasks.md` (starts ≈ `586`): ~21px / ~28px clear ✓. Do **not** shorten the filename — it is the real artifact name.

**Parallel ghost stack** (behind implementer, front chip `x690 y232`): two cards `w106 h72 rx12`, fill `surface-alt`, `border` stroke, no text, at `(x702,y220)` (back, `+12,−12`) and `(x696,y226)` (middle, `+6,−6`). Ghost right edge `808` keeps 8px clear of `qa` (`816`).

**Z-order (rev. 2026-10-18, mandatory):** card → ghost stack → connectors → QA loop → measurement loop → chips/text. The ghosts overlap the `implementer→qa` connector's x-range (`799→808`), so connectors must be drawn **after** the ghosts or the arrow disappears (the shipped file draws ghosts over the connector — fix it).

**QA/review loop arc (rev. 2026-10-18 coordinates, adjusted at implementation):** `path d="M995 340 C 995 372, 743 372, 743 342"` — starts and ends **below the artifact tags** (tag baseline `329`) so the dashes never cross `PR review` / `code · tests`; the original `M995 306 … 743 308` drew through both tags (failed the no-overlap check in the render). Deepest point ≈ `y364`, 12px above the label baseline, `fill none`, stroke `muted` 2px, `stroke-dasharray="5 5"`, `marker-end="url(#arrm)"` (reviewer bottom-center back to implementer bottom-center). Label `auto QA + review loop · fixes on the existing branch`, 13px `muted`, `text-anchor=middle` at `x869 y376` (spans ≈ `700→1038`).

**Measurement loop (NEW, rev. 2026-10-18):**
- **Path:** `M1104 306 V398 Q1104 408 1094 408 H80 Q70 408 70 398 V308` — down from the bottom-center of `✓ PR`, rounded corner (r10), left along the **lane `y=408`**, rounded corner, up into the bottom of `discovery` at its left side (`x=70`, i.e. 10px inside the chip's left edge, so it clears the `brief.md` tag, which starts ≈ `x82`).
- **Stroke:** `tree-connector #484F58`, `stroke-width 1.5`, `stroke-dasharray="2 4"` (dotted — visibly a different line style from the QA loop's `5 5` dashes), `fill none`, `stroke-linecap round`.
- **Arrowhead:** new marker `id="arrd"`, same geometry as `arr`/`arrm` (`viewBox 0 0 10 10`, `refX 8 refY 5`, `markerWidth 6 markerHeight 6` — one step smaller than the others' 7), path fill `#484F58`, applied as `marker-end` (points up into `discovery`).
- **Label:** `shipped → analyst readout → next discovery`, 12px, weight 400, sans, fill `muted`, `text-anchor=middle`, centered at **`x=491 y=412`** — i.e. directly under the `analyst` chip column, so the readout visually belongs to the analyst. Spans ≈ `360→622`.
- **Label knockout:** a `rect x=352 y=400 w=278 h=16 fill=bg #0D1117` drawn after the path and before the label text, so the dotted lane is interrupted behind the label (inline-label pattern). Do not split the path instead — one continuous path keeps the arrow geometry trivial.
- **Clearances:** lane `y408` sits 29px below the QA label baseline (`376`) and ≈35px above the `ON DEMAND` cap-height (`≈443`); right leg `x1104` is 66px right of the QA label's end (`≈1038`); left leg `x70` is right of the 60px margin and ≥12px left of `brief.md`.

**ON DEMAND row:** dot `cx64 cy452`, label `y457 x78`. Chips: top `y=470 h44 rx10`, `surface-alt` fill. Re-spaced to an even pitch (change #6): three chips, equal **190px** boxes, **16px** gaps → x = `60, 266, 472`.

**Footer:** hairline `rule` at `y=548` from `x60→x1140`. Below it, url (mono, left `x60 y572`) and flow summary (sans, right `x1140 y572`). Tagline block sits above-right: `stack-agnostic · config-driven` `y498` + `runs in Claude Code` `y520`, right-aligned `x1140`.

## 3. Type scale

| Element | Size | Weight | Family | Fill |
|---|---|---|---|---|
| Wordmark | 52 | 800 | sans | text / accent |
| Tagline | 19 | 400 | sans | muted |
| Section label (`PIPELINE`, `ON DEMAND`) | 13 | 700, letter-spacing 2 | sans | muted |
| Chip title | **15** (rev. 2026-10-18; was 16 shipped / 18 originally) | 600 | sans | text |
| Chip subtitle | 12 | 400 | sans | muted |
| Artifact tag | 13 | 400 | mono | mono-tag |
| Terminal `✓ PR` | 18 | 700 | sans | success |
| QA loop label | 13 | 400 | sans | muted |
| Measurement loop label (NEW) | 12 | 400 | sans | muted |
| Operational chip text | 15 | 400 | sans | secondary-text |
| Footer tagline | 14 | 400 | sans | secondary-text |
| Footer sub / url / flow | 13 | 400 | mono (url) / sans (flow) | muted |

## 4. Concrete adjustments (prioritized)

1. **Align tagline to wordmark left.** Tagline is at `x=63`, wordmark at `x=60`. Set tagline `x=60`. A 3px hang is visible at this size and reads as sloppy. *(P0, alignment)*
2. **Balance the header-to-pipeline gap.** There is dead space between tagline (`y116`) and the PIPELINE label (`y214`) — ~98px of nothing, while the operational row and footer are cramped at the bottom. Pull the whole pipeline block up ~16px (label `y198`, chips `y232`, tags `y329`, connectors/center `268`) to buy breathing room below and center the composition vertically. *(P0, vertical rhythm)*
3. **Fix chip title/subtitle baselines.** Title `y282` + subtitle `y302` inside a box that ends at `y320` leaves the subtitle 18px from the top edge but only 18px above the artifact zone — vertically it sits low. Retune to title `y280`, subtitle `y300` so the pair is optically centered in the top ~40px of the chip, with the 72px box reading as title-block over a quiet base. *(P1, balance)*
4. **Make the parallel-stack ghosts clearly read as a stack.** Current offsets (`+12,+6` on x, both nudged down) overlap ambiguously and one ghost pokes out the *bottom* near the artifact tag. Use two ghosts offset up-and-right only (`+6,−6` and `+12,−12`), so the stack fans toward the top-right and never collides with the `code · tests` tag below. This is the single most important "systems" signal — it must be unmistakable. *(P1, emphasis)*
5. **Strengthen the `✓ PR` payoff.** It's the reading-order climax but currently the same 72px height as roles while being visually lighter (just text). Keep the narrower width but add nothing new — instead ensure the last connector points *into* it and the green fill/border contrast is the strongest non-blue moment. Confirm the arrow gap before it matches the others (27px). *(P1, emphasis)*
6. **Even out the ON DEMAND row.** The three chips have different widths (178/208/236) sized to their text, producing ragged gaps. Standardize to **equal 190px boxes** on a 16px pitch (x = 60, 266, 472) and center each label; if `guardian · deploy + rollback` overflows 190px, drop to `guardian · deploy` (the "+ rollback" nuance lives in README Status). Equal chips read as "a set of peers," which is the intent. *(P1, consistency)*
7. **De-duplicate the footer flow summary.** The bottom-right `discovery → … → merge` string restates the pipeline row verbatim — redundant with the hero's whole point. Either cut it (preferred — let the visual speak) or demote it to a single quiet token. Keep url + tagline. *(P2, cut redundancy)*
8. **Loop label line length.** `auto QA + review loop · fixes on the existing branch` is long; at 900px width it's fine but tight under the arc. Keep, but ensure it clears the `qa`/`reviewer` artifact tags above it by ≥12px. *(P2, spacing)*

**(rev. 2026-10-18) — `analyst` + measurement loop:**

9. **Insert `analyst` as chip #4 and re-grid the row to 8 chips + terminal** per the table in §2 (w106, gap 20, pitch 126, terminal w72 at `x1068`). Move every chip, tag, connector, ghost and the QA loop to the new x values — nothing keeps its old x. Chip title 16→15. *(P0, the new role)*
10. **Draw the measurement loop** exactly per §2 (path, `tree-connector` 1.5px dotted `2 4`, marker `arrd`, label `shipped → analyst readout → next discovery` 12px `muted` at `x491 y412` with bg knockout). It must be dimmer than the QA loop on all three channels: stroke color (`#484F58` < `#8B949E`), stroke width (1.5 < 2), label size (12 < 13). Never blue, never green, never solid. *(P0, the new idea — but secondary)*
11. **Update `qa`'s artifact tag** `rules ✓` → `rules · events ✓` (qa now also gates that every planned analytics event is instrumented and tested). *(P1, accuracy)*
12. **Do NOT add an `analyst` chip to `ON DEMAND`.** The analyst's on-demand READOUT mode is what the measurement loop depicts; a 4th operational chip would show the same role twice and dilute the "peer set" of operational roles. The row stays `auditor · security`, `investigator · incidents`, `guardian · deploys`. *(P1, avoid duplication)*
13. **Keep the header tagline unchanged** (`An autonomous squad of AI engineers — from spec to merged PR.`) — it is still true, and the loop is shown, not told. *(P2, restraint)*
14. **Update accessible text.** `<title>` stays `SpecOps — autonomous AI engineering squad`. `<desc>` becomes: `A pipeline of AI agents: discovery → architect → ui-designer (for UI features) → analyst → planner → parallel implementers → QA → reviewer → a merged PR, with an automatic QA and review loop, and a measurement loop where the analyst reads the shipped feature's metrics on its readout date and feeds the next discovery; plus on-demand auditor, investigator and guardian roles.` README `<img alt>` (for whoever edits README): `SpecOps — an autonomous squad of AI engineers: discovery → architect → ui-designer (for UI features) → analyst → planner → implementer ×N → qa → reviewer → merged PR, with an automatic QA and review loop and a measurement loop from the shipped PR back to discovery`. *(P1, a11y parity)*

## 5. Visual acceptance checklist (hero)

- [ ] No element crosses the 60px margin; nothing clipped by the card edge.
- [ ] All 8 pipeline role chips + `✓ PR` share one vertical center (`y=268`); arrows sit exactly on it.
- [ ] Connector gaps between chips are uniform (20px; 8 connectors, each 14px long, `x1`=chip right+3, `x2`=next left−3); every arrow terminates just inside the next chip.
- [ ] **(rev.)** Pipeline order left→right is exactly `discovery, architect, ui-designer, analyst, planner, implementer, qa, reviewer, ✓ PR`; the `analyst` chip is at `x=438 w=106`, between `ui-designer` (`x312`) and `planner` (`x564`).
- [ ] **(rev.)** `analyst` chip reads `analyst` / `the metric` / tag `analytics-spec.md`; it has the default `border` stroke (not accent, not green).
- [ ] **(rev.)** `qa` tag reads `rules · events ✓`.
- [ ] **(rev.)** Chip titles are 15px/600; every title keeps ≥6px inner padding left and right in its 106px box (check `ui-designer` and `implementer`).
- [ ] **(rev.)** Adjacent artifact tags keep ≥12px horizontal clearance (check `ui-spec.md` ↔ `analytics-spec.md` ↔ `tasks.md`).
- [ ] **(rev.)** `✓ PR` terminal is `x1068 w72`, right edge exactly `x1140`.
- [ ] **(rev.)** Measurement loop exists: one continuous path from the bottom of `✓ PR` (`x1104`) along lane `y=408` up into the bottom of `discovery` at `x=70`, arrowhead pointing up into `discovery`.
- [ ] **(rev.)** Measurement loop is **dimmer than the QA loop** on every channel: stroke `#484F58` vs `#8B949E`; width 1.5 vs 2; dotted `2 4` vs dashed `5 5`; label 12px vs 13px; arrowhead size 6 vs 7.
- [ ] **(rev.)** Measurement label reads exactly `shipped → analyst readout → next discovery`, 12px `muted`, centered at `x491 y412`, with the dotted lane visibly interrupted behind it (bg knockout).
- [ ] **(rev.)** The blue left→right row is still the only accent-colored flow; neither loop uses blue or green.
- [ ] **(rev.)** Z-order: connectors render above the ghost stack — the `implementer → qa` arrow is fully visible.
- [ ] **(rev.)** Both ghost cards use `surface-alt #11161F`; `#131922` no longer appears in the file.
- [ ] **(rev.)** No text overlaps at 900px render width: QA label (`≈700→1038`, `y376`), measurement label (`≈360→622`, `y412`), `ON DEMAND` label (`y457`), artifact tags (`y329`) and the loops' legs (`x70`, `x1104`) are all mutually clear (≥12px).
- [ ] **(rev.)** `ON DEMAND` row still has exactly 3 chips (no `analyst` chip there).
- [ ] **(rev.)** `<desc>` lists `analyst` between `ui-designer` and `planner` and mentions the measurement loop.
- [ ] `implementer` is the only accent-bordered chip; its two ghost cards fan up-right and never overlap the artifact tag below.
- [ ] `✓ PR` is the only green element in the pipeline row and is the strongest non-blue point.
- [ ] Tagline left edge aligns to wordmark left edge (both `x=60`).
- [ ] ON DEMAND chips are equal width on a uniform pitch; labels centered; none overflow their box.
- [ ] ≤2 color ramps (gray + blue) plus the single green spot; no gradients/glows/shadows.
- [ ] Vertical composition is balanced — header gap ≈ footer gap, no large dead band.
- [ ] Text contrast ≥ 4.5:1 on `#0D1117` for all text ≥13px (muted `#8B949E` = 5.2:1 ✓).
- [ ] Renders legibly at 900px README width; artifact tags and subtitles still readable.
- [ ] `role="img"` with `<title>`/`<desc>` present and accurate.
- [ ] No footer element restates the pipeline row verbatim.

---

# Image 2 — structure.svg

**Objective (1 line):** show the repo is a clean, legible system where **one config file drives the whole squad** — the highlighted `project-profile.md` is the takeaway.

## 1. Visual hierarchy (reading order)

1. **Wordmark `SpecOps`** — 34px/800, top-left; smaller than hero (this is a secondary image), still the brand anchor.
2. **The highlighted `project-profile.md` row** — the green band + bold text + green annotation `← the one config that drives it all`. This is the *thesis* of the image and must win attention over the rest of the tree. It is the 2nd thing the eye lands on despite being mid-list, because it is the only colored/filled row.
3. **The `agents/` block** (the squad — one role per file; **(rev. 2026-10-18) 11 roles across 4 lines**: plan phase / build phase / operational) — the largest labeled group; blue dir name draws the eye.
4. **The remaining dir names** (`workflows/`, `commands/`, `templates/`, `hooks/`, `examples/`, `docs/`) — blue, scannable left column.
5. **Right-column annotations** — muted plain-English gloss per row; supportive, read second within each line.
6. **Footer** — url + summary stat line, quietest.

Enforcement: only two rows carry non-muted emphasis (the `specops/` root name in blue, and the green profile row). Everything else is a calm monospace tree so the one highlight pops.

## 2. Layout & spacing tokens

Canvas `1200×600`. Margin 60px. Card identical to hero.

**Header:** wordmark baseline `y=78 x=60`; sub-tagline `Repository map — one config drives the whole squad.` baseline `y=106`, **`x=60`** (fix the current `x=62`, change #1).

**Tree block (mono, 16px):**
- Left text `x=70`.
- **Line-height = 26px**, first row baseline `y=156`, running `156, 182, 208, … 520` (14 rows).
- Tree glyphs (`├──`, `│`, `└──`) in `tree-connector`; indentation via leading glyph tspans.
- **Annotation column x = 540** (right-column gloss on every row), muted, same baseline as its row.

**Highlight band:** `rect x60 y=377 w1080 h26 rx6`, fill `success-bg`, stroke `success-border`. Must be **vertically centered on the `project-profile.md` row** (baseline `y390`): for a 26px band and 16px mono text, top = `390 − 26 + 6 = 370`… see change #2 — retune to `y=377` so the cap-height of the row sits centered in the band.

**(rev. 2026-10-18) Tree grid with `analyst` — supersedes the line-height/baseline/band values above.**
Adding `analyst` cannot fit on an existing agents row: the leaf text must end before the annotation column (`x540`, minus ≥12px), i.e. ≤ ~47 mono chars including the 8-char glyph prefix, and `discovery · architect · ui-designer · analyst` (45 + 8) or `analyst · planner · implementer · qa · reviewer` (47 + 8) both overflow. So the agents block becomes **4 rows** (plan phase / build phase split), the tree grows from 15 to **16 rows**, and line-height drops **26 → 24** so the last row still lands on `y=520`.

- Baselines: `160 + 24k`, k = 0…15 → `160, 184, 208, … 520`. Left text `x=70`, annotation column `x=540` (unchanged).

| k | y | Left column (glyph prefix in `tree-connector`) | Right annotation (`muted` unless noted) |
|---|---|---|---|
| 0 | 160 | `specops/` (accent) | `Claude Code plugin · MIT` |
| 1 | 184 | `├── ` `agents/` (accent) | `the squad — one role per file` |
| 2 | 208 | `│   ├── ` `discovery · architect · ui-designer` | `brief → spec → design` |
| 3 | 232 | `│   ├── ` `analyst · planner` **(NEW row)** | `metrics + readout → tasks` |
| 4 | 256 | `│   ├── ` `implementer · qa · reviewer` | `build ×N → gate → PR` |
| 5 | 280 | `│   └── ` `auditor · investigator · guardian` | `security · incidents · deploy` |
| 6 | 304 | `├── ` `workflows/` | `deterministic orchestrator` |
| 7 | 328 | `│   └── ` `feature-pipeline.js` | `gates · QA retry · review loop` |
| 8 | 352 | `├── ` `commands/` | `/sdd-init · /sdd-run · /sdd-feature` |
| 9 | 376 | `├── ` `templates/` | `copied into your repo` (`secondary-text`, as shipped) |
| 10 | 400 | `│   ├── ` `project-profile.md` (700, `text`) | `← the one config that drives it all` (700, `success`) |
| 11 | 424 | `│   ├── ` `constitution.md` | `principles & non-negotiables` |
| 12 | 448 | `│   └── ` `ci/` (accent) | `reviewer · followup · validate` |
| 13 | 472 | `├── ` `hooks/` | `cross-platform memory sync` |
| 14 | 496 | `├── ` `examples/acme-saas/` | `a worked profile (different stack)` |
| 15 | 520 | `└── ` `docs/` | `methodology · ci-setup · extending` |

- Leaf role lists stay `secondary-text`; `analyst` gets **no** special color or weight (the profile row remains the only emphasized row).
- Row 2's old annotation `brief → spec → design` and row 4's `build ×N → gate → PR` replace the old single row `tasks → build ×N → gate → PR`.
- **Highlight band (rev.):** `rect x60 y=383 w1080 h22 rx6`, `success-bg` fill, `success-border` stroke — centered on the cap-height of the `y=400` row (cap center ≈ `394`). Clearance: row `376` descenders end ≈ `380` (3px above band), row `424` cap top ≈ `412.5` (7px below band). The band shrinks 26→22 because the line pitch shrank to 24; a 24+px band would touch its neighbours.

**Footer:** hairline `y=548` `x60→x1140`; url mono left `x60 y572`; summary sans right `x1140 y572`.

## 3. Type scale

| Element | Size | Weight | Family | Fill |
|---|---|---|---|---|
| Wordmark | 34 | 800 | sans | text / accent |
| Sub-tagline | 16 | 400 | sans | muted |
| Root dir `specops/` | 16 | 400 | mono | accent |
| Dir names (`agents/` …) | 16 | 400 | mono | accent |
| Leaf role/file lists | 16 | 400 | mono | secondary-text |
| `project-profile.md` (highlight) | 16 | 700 | mono | text |
| Profile annotation | 16 | 700 | mono | success |
| Tree glyphs | 16 | 400 | mono | tree-connector |
| Annotations (right col) | 16 | 400 | mono | muted |
| Footer url / summary | 13 | 400 | mono / sans | muted |

## 4. Concrete adjustments (prioritized)

1. **Align sub-tagline to wordmark left** — `x=62` → `x=60`, matching the hero fix. *(P0, alignment)*
2. **Center the highlight band on its row.** With text baseline `y=390` and a 26px band, the band must vertically bracket the glyph cap-to-baseline. Set band `y=377` (so it spans ~`377→403`, centering the 16px text whose visual center ≈ `385`). Verify optically: equal green above and below the letters. Currently `y=373` sits slightly high. *(P0, the thesis element must be pixel-clean)*
3. **Tighten the annotation column consistency.** All annotations start at `x=540`; confirm none wrap or collide with the card's 1140 right margin. Longest is `← the one config that drives it all` (green) and `/sdd-init · /sdd-run · /sdd-feature` — both must end before `x=1140`. At 16px mono, `x540` + ~44 chars ≈ 1090, safe. Keep `x=540`. *(P1, verify)*
4. **Make the two blue emphasis levels distinct from the green one.** Dir names and the root are both `accent` blue; the profile row is the *only* green. Good — but ensure no other row accidentally uses bold or green. Audit: only `project-profile.md` line carries `font-weight=700` + green. *(P1, protect the single highlight)*
5. **Vertical fit.** 14 rows at 26px from `y156` end at `y520`; footer hairline at `y548`. Gap below last row (`520→548` = 28px) roughly matches header gap (wordmark `78` → first row `156` minus header block). Acceptable; do **not** add rows without recomputing. If a row is ever added, reduce line-height to keep the last row ≤ `y520`. *(P2, guardrail)*
6. **Footer summary parallelism with hero.** `9 agents · 3 ways to run · tiered CI · zero stack assumptions` is a strong stat line — keep it. Ensure it visually mirrors the hero footer (same size 13, same right alignment, same muted). *(P2, cross-image consistency)*

**(rev. 2026-10-18) — `analyst`:**

7. **Re-grid the tree to 16 rows at 24px** per the table above, inserting `analyst · planner` as its own agents row and splitting `implementer · qa · reviewer` onto the next. Every row's `y` changes; the highlight band moves to `y383 h22`. *(P0)*
8. **Footer count:** `10 agents · 3 ways to run · tiered CI · zero stack assumptions` → **`11 agents · 3 ways to run · tiered CI · zero stack assumptions`**. *(P0, accuracy)*
9. **Accessible text:** `<desc>` → `Directory layout of SpecOps: agents (the eleven roles), workflows (the orchestrator), commands, templates (including the single project-profile that drives everything), hooks, examples and docs.` (fixes the stale "nine roles"). README `<img alt>` → `SpecOps repository map: agents/ (the eleven roles), workflows/ (the orchestrator), commands/, templates/ with the single project-profile.md that drives everything, hooks/, examples/acme-saas/, and docs/`. *(P1, a11y parity)*

## 5. Visual acceptance checklist (structure)

- [ ] No element crosses the 60px margin; no annotation reaches `x>1140`.
- [ ] **(rev.)** All 16 tree rows share a uniform 24px line-height; baselines land exactly on the `160 + 24k` grid (k = 0…15), last row at `y=520`.
- [ ] **(rev.)** The agents block has exactly 4 leaf rows, in order: `discovery · architect · ui-designer` / `analyst · planner` / `implementer · qa · reviewer` / `auditor · investigator · guardian` — 11 role names in total, each appearing once.
- [ ] **(rev.)** No left-column text extends past `x=528` (≥12px before the `x540` annotation column) at 16px mono.
- [ ] **(rev.)** Footer reads `11 agents · 3 ways to run · tiered CI · zero stack assumptions`.
- [ ] **(rev.)** `<desc>` says "the eleven roles".
- [ ] Highlight band is vertically centered on the `project-profile.md` row (equal green above/below the glyphs) — **(rev.)** band `y383 h22`, and it touches neither the `y376` nor the `y424` row.
- [ ] `project-profile.md` is the **only** row with bold weight and the only green text/band — nothing else competes.
- [ ] Left column: only dir names and root are blue; leaf lists are `secondary-text`; glyphs are `tree-connector`.
- [ ] Right-column annotations all start at `x=540` and are muted.
- [ ] Sub-tagline left edge aligns to wordmark (`x=60`).
- [ ] ≤2 color ramps (gray + blue) plus the single green spot; no gradients/glows.
- [ ] Text contrast ≥ 4.5:1 on `#0D1117` for all rows (incl. `tree-connector #484F58` used only for decorative glyphs, not information-bearing text).
- [ ] Renders legibly at 900px README width; 16px mono still crisp, tree indentation still parseable.
- [ ] `role="img"` with `<title>`/`<desc>` present and accurate.
- [ ] Footer mirrors hero footer treatment (position, size, color).

---

## Cross-image consistency contract

- [ ] Identical card treatment (bg `#0D1117`, border `#30363D`, `rx18`, 60px margin).
- [ ] Identical wordmark construction (`Spec` text + `Ops` accent), scaled per image (52 hero / 34 structure).
- [ ] Identical footer system (hairline `y548`, mono url left, summary right, size 13, muted).
- [ ] Shared token table only — zero one-off colors across the two files.
- [ ] Both read correctly embedded at `width=900` in GitHub light **and** dark themes (self-contained dark card proves this).
- [ ] **(rev. 2026-10-18)** Role count agrees across images: hero shows 8 pipeline chips + 3 `ON DEMAND` chips = 11, structure lists 11 role names and its footer says `11 agents`; the hero pipeline order matches the structure's agents rows order.
- [ ] **(rev. 2026-10-18)** Light/dark check of the measurement loop: the `#484F58` dotted stroke is drawn only inside the `#0D1117` card, so it never sits on GitHub's white page background; verify it is still perceptible (not vanished) on the dark card at 900px in both GitHub themes, and its label remains `muted` (5.2:1).
