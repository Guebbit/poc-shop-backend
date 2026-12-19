---
source: src/modules/tax-rules/presenter.ts
source_sha256: 03573e7cb0760f63d2acdd29076d97f4e142f4528dc3e80babc3faaba8b75d0c
context_sha256: 8ae35b0b818802c54f41f6c5de5b9e2a9643fde1ead57a62bbb3e59d0e7f2845
generated_at: 2026-12-19T12:19:03.172080+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/presenter.ts

## Purpose
Converts stored tax-rule rows into the wire shapes declared in `openapi.yaml`. For each entry, the start day (`validFrom`) is converted to a day on the shop's calendar, and the creation instant (`createdAt`) becomes an ISO string. It is the single place where this row-to-contract conversion happens for the tax-rules module.

## Key elements
- `presentTaxRate(row: TaxRateRow): TaxRate`: presents a VAT rate row.
- `presentExemptionReason(row: ExemptionReasonRow): ExemptionReason`: presents an exemption-reason row.
- `presentCountrySetting(row: CountrySettingRow): CountrySetting`: presents a country-setting row.

All three do the same thing. They spread the row, then override two fields:
- `validFrom` is set to `shopDayOf(row.validFrom)`.
- `createdAt` is set to `row.createdAt.toISOString()`.

## Relationships
- `./model`: supplies the row types `TaxRateRow`, `ExemptionReasonRow` and `CountrySettingRow` that the presenters take as input.
- `@types` (`src/types/index.ts`): supplies the contract types `TaxRate`, `ExemptionReason` and `CountrySetting` that the presenters return.
- `@modules/shop` (`src/modules/shop/index.ts`): supplies `shopDayOf`, which converts the stored start instant into a shop-calendar day. `src/modules/shop/service.ts` is a neighbor, but this file doesn't import it directly.
- `src/modules/tax-rules/services/entries.ts`: a graph neighbor. This file does not import it, and the content doesn't show how the two interact.

## Notes
- The presenters spread the whole row (`...row`), so any extra fields on a row pass through to the output unless the contract type excludes them.
- Only `validFrom` and `createdAt` are transformed. If a row type gains another date or instant field, these functions won't convert it.
- The module docs point to `docs/understand/layers.md` and `docs/modules/tax-rules.md` for the layer and pipeline context.
