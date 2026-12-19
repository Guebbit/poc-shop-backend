---
source: src/modules/tax-rules/defaults.countries.yaml
generated_at: 2026-12-19T12:18:04.623085+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/defaults.countries.yaml

## Purpose
Seed data for per-country tax configuration. `tax-rules:bootstrap` (run by `deploy:setup`) writes these values into the database once, so a new deployment starts with sensible figures. Afterwards the staff's screen owns the data. The figures are best-effort and have not been reviewed by an accountant (see the alert in README.md).

## Key elements
The file is keyed by country code. Only `IT` is defined. Each country has three lists:
- `rates`: VAT rates, each with `taxClass`, `rate` and `validFrom`. Italy has `standard` (0.22), `reduced` (0.1), `second_reduced` (0.05) and `super_reduced` (0.04), all valid from 2013-10-01.
- `exemptionReasons`: entries with `key`, `text`, `naturaCode`, `legalReference` and `validFrom`.
  - `art_10`: Natura code N4, art. 10 DPR 633/72.
  - `art_7_septies`: Natura code N2.1, art. 7-septies DPR 633/72.
- `countrySettings`: per-country settings.
  - `allowedCategories` is `[S, E]`.
  - `stamp` holds the stamp duty: `threshold` '77.47', `amount` '2.00', and `naturaCodes` [N2.1, N2.2, N3.5, N4].
  - `validFrom` is 2013-10-01.

## Relationships
- `src/modules/tax-rules/openapi.yaml` is the only listed graph neighbor. The content here does not show how the two files interact.
- The header comment says the file is read and checked by `src/modules/tax-rules/defaults.ts`, and is written to the database by `tax-rules:bootstrap`.

## Notes
- **Seeding is once per kind.** Each kind (rates, reasons, settings) is seeded only while it has no entries at all. Editing this file does nothing on a database that already has entries.
- **Past start dates.** `validFrom` is a calendar day on the shop's calendar. A rate or reason may start in the past here, but the staff's screen refuses that.
- **Zero rate.** Italy has no zero-rated domestic sale of goods, so `Z` there means an art. 15 exclusion.
- **Stamp duty.** It applies to the VAT-free amount over the threshold, for the listed Natura codes.
- **Quoting.** `threshold` and `amount` are quoted strings, while `rate` is a number.
