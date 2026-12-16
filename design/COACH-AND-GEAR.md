# FitVision: coach workspace and gear (first reviewable slice)

The landing page stays focused on one real counted rep. The signed-in training loop is: **accept coach pairing → see today's plan → use the existing workout runner → privately preview what to share**. A coach can use the check-in to set the next plan. Weekly completion counts checked-in assigned movements; it is not a daily streak and does not punish rest days.

## What exists

- A FitVision account can opt into coach mode. One-use short-lived codes require active acceptance. Either participant may revoke a pairing. Private plans, check-ins and text chat are scoped to an active pairing. Re-pairing creates a new history boundary.
- Coach plans use the six supported exercise types and existing routine runner, with dates, sets and rep targets. Starting an assigned workout explicitly requests camera access. Setup states and local inference stay separate from sharing.
- The workout summary can prepare a short account-bound draft locally, one receipt per completed movement. The trainee previews and explicitly sends each check-in. Counts reported by the device are labeled separately from manual input; neither means the coach has seen footage or that form was verified. The service never accepts video or landmarks for these records.
- Seller mode uses the same account. Sellers can create/edit/hide/delete their own gear listings. Catalogue entries link out to the merchant's HTTPS URL, which FitVision does not fetch, validate as a seller identity, or process for payments.

## Product decisions

1. **Today beats a feature grid.** Highlight the next assigned workout and put equipment requirements before the camera boundary, not next to the live counter.
2. **Results explain provenance.** Keep plans, counted reps and manual notes distinct rather than inventing an accuracy score. Let a coach change the next plan, not diagnose a trainee.
3. **Conversation is private and lightweight.** Start with text in the active pairing. Workout-threaded replies, notifications, and attachments are later improvements, not simulated features.
4. **Avoid an unmoderated public marketplace.** No payout, inventory, returns, shipping, affiliate tracking or payment setup is included. Add a report-and-takedown process and test with invited sellers before open enrollment.

## Release gates

- Confirm unrelated accounts cannot read or write plans, messages or check-ins, and revocation immediately blocks new access.
- Review the day-to-day coach flow with one trainer and a few trainees before gauging retention. Check Android Chrome and iPhone Safari for consent/recovery; headless camera replay is not physical-device evidence.
- Check migration and rollback on a disposable Postgres database before using any production database. Use local dummy accounts/listings for integration tests, not real clients or purchases.
- No production deploy, merchant outreach, live payment integration or public launch is implied by this draft.
