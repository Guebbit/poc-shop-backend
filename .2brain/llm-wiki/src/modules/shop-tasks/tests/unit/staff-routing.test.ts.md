---
source: src/modules/shop-tasks/tests/unit/staff-routing.test.ts
source_sha256: cf56f251a8fee186cbeee0c54578bcd1c0d760d4fb99b3f2dd20574167f26907
context_sha256: bde2c9331edaed759fba5d2be64a0a7c31b7cca7d277e2f75eda11b63de88443
generated_at: 2026-12-14T14:13:53.721474+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/tests/unit/staff-routing.test.ts

## Purpose
Unit tests guarding the shop's staff-notice configuration. They check that every staff notice code has a route naming real permission sets, that each summary row links to the screen listing what it counts, and that the staff mails (single notice and digest) are fully translated in the served languages (`en`, `it`).

## Key elements
- **`PAGES`**: alias for `FRONTEND_LINK_RULES.staffPages`, the shared staff screen paths the links are compared against.
- **`CODES`**: keys of `SHOP_STAFF_ROUTES`, so new codes are covered without editing the test cases.
- **`describe('SHOP_STAFF_ROUTES')`**:
  - For every code whose `sets` is not `'per-notice'`, each named set must exist in `PERMISSION_SETS`.
  - Only `purchase-hold-placed` and `outcome-unknown` have `email: 'now'`; `return-requested` is `'none'`.
  - There are 14 codes in total, 11 of which are in `SUMMARY_PAGES`. The test's description says three are announced and eleven are counted.
- **`describe('summaryLinkOf')`**: for each of the 11 summary codes, `summaryLinkOf(code)` equals `{ template: <matching PAGES entry>, parameters: {} }`.
- **`describe('the mails')`**, run for `en` and `it`:
  - `staffNoticeEmail` for a purchase hold: no untranslated `shop-tasks.staff-mail` keys in the subject or summary. The link ends in `/<locale>/users/u1`, and the serialized mail contains no `@`, so only ids and instants appear.
  - `staffNoticeEmail` for `outcome-unknown`: the subject contains the subject name (`2026-000041`), no untranslated keys, and the link ends in `/<locale>/orders/o1`.
  - `staffDigestEmail` with all 11 summary codes at count 4: template is `shop-tasks.staff-digest`, the subject equals the translated digest subject, there are 11 lines, and each line's text has no untranslated key and contains `4`. Each link contains `/<locale>/`.

## Relationships
- `src/modules/shop-tasks/staff-routing.ts`: provides `SHOP_STAFF_ROUTES`, `SUMMARY_PAGES` and `summaryLinkOf`, the subject under test.
- `src/modules/shop-tasks/emails.ts`: provides `staffDigestEmail`.
- `src/modules/notifications/index.ts` (and `emails.ts`): provides `staffNoticeEmail`.
- `src/kernel/permissions.ts`: provides `PERMISSION_SETS`, the vocabulary of valid set names.
- `src/infrastructure/http/frontend-link.ts`: provides `FRONTEND_LINK_RULES`, whose `staffPages` give the expected link paths.
- `src/infrastructure/i18n/index.ts` (and `context.ts`): `translator(locale)` is used to compute the expected digest subject.

## Notes
- `'per-notice'` routes are skipped in the permission-set check because their producer names the sets, typed against the vocabulary. The test body repeats the `'per-notice'` guard as a type narrow.
- The hard-coded counts (14 codes, 11 summary rows) will need updating when codes are added. The per-code `summaryLinkOf` table is also written out by hand.
- Missing translations are detected by checking that output does not contain the `shop-tasks.staff-mail` key prefix.
