# <Product> — Tracking Plan

> **Owner:** the `analyst` role — every feature updates this file through its `analytics-spec.md`.
> **Pair:** the metrics tree says *what* we measure and *why*; this file says *which event* feeds it.

The single catalog of product events. An event not listed here does not exist for dashboards and
decisions. Renaming an event or parameter breaks history in every destination: never rename without
recording the date and the old name in the changelog.

---

## 1. Destinations and their role

| Destination | When it collects | What it is for | Limit that drives the design |
|---|---|---|---|
| `<product analytics, e.g. PostHog / Amplitude / Mixpanel>` | | funnels, paths, per-user debugging, flags, experiments | |
| `<aggregate/marketing, e.g. GA4 / Firebase Analytics>` | | aggregate reports, cohorts, acquisition, warehouse export | name/param length, param count, registration of custom dimensions |
| **`<source-of-truth datastore>`** | always | **business facts** | — |

**Golden rule:** client events are best-effort. Every metric that counts a business fact must be
computable from the datastore. The event explains the behaviour *around* the fact.

Identity: `<the user id used as distinct id — never an email unless the profile says so>`.

---

## 2. Conventions

- **Event name:** `<e.g. object_action, snake_case English>`
- **Parameters:** `<case>`; enumerated values `<case>`
- **Booleans:** `<native / string 'true'/'false' — pick what the strictest destination supports>`
- **Screens / pages:** `<automatic via router observer? naming source?>` — renaming a route breaks history
- **No PII:** `<list>`
- **New events go through the instrumentation layer** (`<path>`), never inline calls in UI code

---

## 3. Destination limits (check on every new event)

| Limit | Value | What happens when exceeded |
|---|---|---|
| Event name length | | |
| Reserved names / prefixes | | |
| Parameters per event | | |
| Parameter value length | | |
| Distinct event types | | |
| Parameters reportable without manual registration | | |

---

## 4. Event catalog

**Status:** ✅ active (emitted and seen in the provider) · 🟡 instrumented (emitted, not seen recently) ·
⚪ no trigger (method exists, no caller) · 📝 planned (in an analytics-spec, not built) · ⛔ legacy

### 4.x `<Domain>`
| Event | Parameters | Source (file / caller) | Status | Notes |
|---|---|---|---|---|

---

## 5. Known collection pitfalls

`<e.g. two surfaces share one project and must be filtered; environments mixed; automatic SDK events
that duplicate custom ones; a destination that only collects in release builds; silent truncation>`

---

## 6. Debts in the current tracking

| # | Problem | Where | Proposal |
|---|---|---|---|

---

## 7. Instrumentation gaps (what is not measured yet)

Ordered by decision value. Each one becomes an item in the analytics-spec of the feature that touches the area.

1.

---

## Changelog
| Date | Change |
|---|---|
