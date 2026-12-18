# Board minutes — 2026-01-05 (Acme, fictional example)

> Example output of `/sdd-board` for the fictional Acme profile. Every number is made up.
> Real meetings also leave `dossier.md`, `opinion-*.md` and `devils-advocate.md` in the same folder.

## Situation in 5 lines
- Monthly active users 412 (+6% vs. December), weekly active approvers 188 — the North Star grew for the 3rd period in a row.
- Product cost $1,920/month → **$4.66 per active user**, far above the $0.35 target: 71% is the receipt-OCR model.
- Activation is the worst lever: 38% of new teams never submit a first expense.
- No new legal risk in the 9 merged PRs; the GDPR data-processing addendum with the OCR vendor is still unsigned.
- PostHog at 64% of the monthly free tier with 26 days left (yellow).

## Traffic light: yellow (412 active users vs. goal 450)

## Decisions for the PO (at most 3, by importance)
### D1 — Switch receipt OCR to the smaller model for receipts under 1 MB?
- Board recommendation: **yes**
- Why: cuts the largest cost line by an estimated 60% (assumption, from a 200-receipt sample) without touching large or multi-page receipts.
- Cost: ~1 day of development; saves ~$800/month.
- Devil's advocate: "the 200-receipt sample is all from 3 teams" → adjusted: roll out to 50% of teams and compare correction rate.
- Check on: 2026-02-02 with OCR correction rate and OCR cost per receipt.

### D2 — Send a "submit your first expense" in-app checklist to teams created in the last 30 days?
- Board recommendation: **yes**
- Why: activation is the worst lever; 61 teams are stuck before the first expense.
- Cost: $0 (existing in-app messaging); small dev effort.
- Devil's advocate: stands — cheap and reversible.
- Check on: 2026-01-26 with first-expense rate of new teams.

### D3 — Sign the OCR vendor's data-processing addendum before EU onboarding?
- Board recommendation: **yes**
- Why: EU teams' receipts already reach the vendor; the published privacy policy lists it as a processor.
- Cost: none; needs a lawyer's review (counsel is triage).
- Devil's advocate: stands.
- Check on: 2026-01-19 — signed copy in `docs/privacy/dpa/`.

## Discarded in this meeting (and why)
- Paid LinkedIn campaign ($1,200): overturned by the devil's advocate — activation, not acquisition, is the bottleneck.

## Growth options on the radar
| Option | Lever | Audience | Expected effect (assumption) | Cost/month | Depends on dev? |
|---|---|---|---|---|---|
| Win-back email to teams inactive 30+ days | reactivation | 47 teams | 5–8 teams back | $0 | no |
| Accountant referral program | acquisition | — | 10 teams/quarter | $300 | medium |

## Follow-up on previous decisions
- 2025-12-08/D1 (annual-plan discount) — accepted; 3 of 14 teams switched; check again 2026-02-02.

## Data gaps the PO can close
- LinkedIn page analytics are a manual export, last updated 2025-12-20.

## Files
`dossier.md` · `opinion-finance.md` · `opinion-growth.md` · `opinion-counsel.md` · `devils-advocate.md` · `growth-draft-1.md`
