# <Product> — Metrics Tree

> **Owner:** the `analyst` role. **Pair:** the tracking plan (which event feeds each metric).
> Nothing here is a locked decision until it appears as ✅ in "Open decisions".

This document answers three questions: **what** we measure, **why** each number matters (which decision
it informs), and **where** it comes from. A metric that informs no decision does not enter — it becomes
dashboard noise.

---

## 1. North Star

**Declared in the constitution:** `<e.g. weekly active teams>`

**Value metric (optional, PO decision):** `<a metric that only grows when users receive the value the
product promises — e.g. "teams that closed ≥1 report this week" — and that cannot be gamed by sheer volume>`

Source: `<source-of-truth datastore>` (business fact, not a client event).

---

## 2. The tree

```
                         North Star  ·  (value metric)
                                   │
   ┌──────────────┬────────────────┼────────────────┬──────────────────┐
ACQUISITION   ACTIVATION      ENGAGEMENT        RETENTION        PRODUCT HEALTH
installs /    signup → first  the constitution's  D1 / D7 / D30    data quality · errors
signups       value moment    engagement loop     value retention  guardrails
```

Legend for **measurable today**: ✅ yes · 🟡 partial · ❌ no (instrumentation missing — see tracking plan).

---

## 3. Metrics by branch

### 3.1 Acquisition
| Metric | Definition | Source | Today | Decision it informs |
|---|---|---|---|---|

### 3.2 Activation — "did the user reach the value?"
| Metric | Definition | Source | Today | Decision it informs |
|---|---|---|---|---|
| Activation rate | % of signups reaching `<first value moment>` within `<N>` days | datastore | | |
| Time to value | median hours signup → first value moment | datastore | | |

### 3.3 Engagement — one row group per moment of the engagement loop
| Moment | Metric | Source | Today | Decision it informs |
|---|---|---|---|---|

### 3.4 Retention
| Metric | Definition | Source | Today | Decision it informs |
|---|---|---|---|---|
| Retention D1 / D7 / D30 | signup cohort that comes back | analytics | | |
| **Value retention** | cohort that repeats the value moment | datastore | | |

### 3.5 Product health
| Metric | Definition | Source | Today | Decision it informs |
|---|---|---|---|---|

---

## 4. Guardrails — what must **not** go up

These exist to **alarm**, never to be optimized. A feature that improves a metric above and worsens a
guardrail is not winning.

| # | Guardrail | Definition | Alarm |
|---|---|---|---|
| G1 | `<e.g. compulsive use — % users with > N actions/day>` | | |

---

## 5. Dashboards

Few, each with an owner and a reading cadence. A dashboard nobody reads on a schedule is not created.

| Dashboard | Tool | Cadence | Content |
|---|---|---|---|
| Weekly pulse | | weekly | North Star, activation, value retention, guardrails |

---

## 6. How a feature enters here

1. `discovery` captures success metrics in business language in `brief.md`.
2. `analyst` (PLAN) turns them into the feature's `analytics-spec.md` with a readout date.
3. `planner` creates the instrumentation tasks; implementers instrument with tests.
4. `qa` checks every planned event fires on its trigger and is tested.
5. On the readout date, `analyst` (READOUT) records the result against the hypothesis.
6. This file and the tracking plan are updated.

---

## 7. Open decisions (PO)

| # | Decision | Options | Status |
|---|---|---|---|

---

## Changelog
| Date | Change |
|---|---|
