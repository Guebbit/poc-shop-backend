---
source: src/modules/tax-rules/services/entries.ts
source_sha256: d0ebb81d35e79ca3c831e1441cabf1de25398e408f616f736ae68921122711ed
context_sha256: abeee6402ef2ea7150f593b6e2a210eb26f0ab3445116dec99fdb5ac7696acb7
generated_at: 2026-12-19T12:20:12.431495+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/services/entries.ts

## Purpose
The tax-rules module's service for adding and listing its three kinds of entry: VAT rates, exemption reasons and country settings. A public add checks that the start day is today or later on the shop's calendar. It then writes the entry, records an audit row and answers 201. The `insert*` functions write without the date check. They exist for starting values and are meant to stay behind `bootstrap`.

## Key elements
- `Page<TWire>` and `PageFilters`: the shape of a list response (`items` plus `meta`) and the `page`/`pageSize` inputs from a query string.
- `insertTaxRate`: writes a rate inside `announceInTransaction`, which announces a `tax_rate.added` event (`TAX_RATE_ADDED`, payload `{ taxClass }`) in the same transaction. After the write it records a `ADMIN_TAX_RATE_CREATED` audit entry and returns the stored row.
- `insertExemptionReason` and `insertCountrySetting`: the same write-then-audit pattern. They use plain repository `create` calls with no event.
- `addTaxRate`, `addExemptionReason`, `addCountrySetting`: the checked adds. Each calls `addChecked` with its insert function and presenter. They return `ResponseSuccess` (201) or a 422 `ResponseReject`.
- `listTaxRates`, `listExemptionReasons`, `listCountrySettings`: search with `UNSCOPED` and `NEWEST_FIRST`, record a `*_VIEWED` audit, and present each row.
- Private helpers:
  - `creatorOf` returns the caller id, or `'unknown'` if there is none.
  - `refusePast` builds the 422 field error on `validFrom` with the i18n message `tax-rules.valid-from-past`.
  - `addChecked` is the shared refuse-or-insert-and-present flow.

## Relationships
- **`../repository`**: the three repositories supply `create` and `search`.
- **`../model`**: supplies the row types and `NEWEST_FIRST`.
- **`../presenter`**: converts rows to wire shapes.
- **`../audit`**: supplies the audit action constants. Writes go through `recordAudit` from `infrastructure/observability/audit`.
- **`../events`**: supplies `TAX_RATE_ADDED`. The announcement goes through `announceInTransaction` in `kernel/outbox`.
- **`@modules/shop`**: `shopDayOf` and `startOfShopDay` convert between shop-calendar days and stored dates.
- **`infrastructure/http/response`**: supplies `generateSuccess`, `generateReject` and `fieldError`.
- **`infrastructure/i18n`**: `t` translates the refusal message.
- **`infrastructure/persistence`**: supplies `UNSCOPED` and `PaginatedMeta`.
- **`src/modules/tax-rules/services/bootstrap.ts`**: a graph neighbor. The module header says the `insert*` functions stay behind `bootstrap`, which seeds the starting values.

## Notes
- The past-date check compares `YYYY-MM-DD` strings lexically against `shopDayOf(new Date())`.
- The audit is called after the write and is not awaited. For tax rates, the outbox announcement is in the transaction but the audit is not.
- The comment on `insertTaxRate` explains the event: it closes a missing-rate to-do for the class, even for a future start. If the class still has no rate in force, the next refusal opens the to-do again.
- Only tax-rate creation emits an event. The other two entry kinds do not.
- Listing is audited as a view action for every call.
