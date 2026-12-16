# Gear marketplace review and takedown

Gear still links to third-party merchants; FitVision does not charge buyers, verify inventory, or load a merchant page itself. This is the first safety pass for a limited seller pilot, not permission to open or deploy it.

## What the buyer and seller see

- A buyer can flag an unsafe link, a misleading listing or suspected counterfeit, with an optional short note. Nothing is submitted before the buyer presses **Send report**. Ask people not to enter card details, passwords or other personal information. A duplicate receives the same receipt without creating another pending report.
- A report is not a takedown. A moderator decides whether to dismiss it or hide the listing. The seller sees a hold on their listing, not the report, buyer identity or private note. The buyer is not asked to contact the merchant.
- A hold is independent of the seller’s active switch. The hold cannot be cleared by re-saving an active listing. Removing a hold restores eligibility; a seller who had hidden the listing still has to choose to publish it.

## Staff procedure

1. On an approved test/preview environment only, configure `GEAR_MODERATOR_USER_IDS` with explicitly approved existing account IDs. An unset allowlist grants access to nobody. Do not make every seller a moderator, or choose a production account without approval.
2. Open `/gear/moderation` using a staff account. Review the reported listing snapshot and reason. A suspected merchant URL is plain text, not a link or preview; do not open a suspicious destination as part of routine triage.
3. Confirm **Hide listing** when a listing should leave the public catalogue, or **Dismiss report** when no action is warranted. A report does not establish wrongdoing. Review and records remain access-controlled.
4. Open **Hidden decisions** to find a resolved hold. Use **Remove hold** only after reviewing the current listing. A past decision and the submitted listing snapshot are retained for accountability. Seller removal does not require staff to erase a report record.
5. In production keep seller enrollment closed until somebody owns the queue and has agreed a review cadence. No realtime alerts or outbound handling are part of this feature.

## Release checks

- Prove a normal account and the seller cannot see the private queue or clear a hold. Verify that a held listing disappears immediately for signed-out visitors.
- Check duplicate reporting, staff resolution, restoration, and seller-side unpublished state against a disposable database and on a phone-sized viewport.
- Before opening a wider pilot agree who handles requests, what retention is necessary, and how to escalate or reverse an incorrect takedown. Do not infer brand approval or merchant trust from HTTPS alone.
