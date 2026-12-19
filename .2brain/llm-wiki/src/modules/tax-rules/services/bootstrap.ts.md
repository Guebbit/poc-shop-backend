---
source: src/modules/tax-rules/services/bootstrap.ts
source_sha256: 1b87cd374754eaac99bb4caa587fb7b28a41dfae6251f7376ef8662b343a7b4b
context_sha256: 9ef154d5759528af206a211f0ece8b4a797d98f9320ec248428a3206dd02be46
generated_at: 2026-12-19T12:19:57.364609+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/services/bootstrap.ts

## Purpose
Seeds a shop's tax-rule data from a country's built-in defaults. Each kind of entry (tax rates, exemption reasons, country settings) is written only while that kind has no entries at all, and the writes are audited as the system actor. Running it again adds nothing, because a kind with any entry is treated as belonging to the staff.

## Key elements
- `BootstrapReport`: the result of one run.
  - `known`: whether defaults exist for the country.
  - `written`: the number of entries written per kind (`rates`, `exemptionReasons`, `countrySettings`).
- `seedKind(isEmpty, entries, insert)`: internal helper. It calls `isEmpty()`. If the kind is empty, it inserts every entry concurrently and resolves to the entry count. Otherwise it resolves to `0`.
- `bootstrap(country)`: the exported entry point. It takes an ISO 3166 alpha-2 country code and does the following:
  - It looks up `defaultsFor(country)`. If there are none, it returns `known: false` with all counts at 0 and writes nothing.
  - Otherwise it builds a system caller context with `systemCallerContext('TaxRule')`.
  - It seeds the three kinds in parallel and returns `known: true` with the counts.

## Relationships
- `src/kernel/permissions.ts`: provides `systemCallerContext`, which supplies the system-actor context passed to every insert.
- `src/modules/tax-rules/defaults.ts`: provides `defaultsFor`, which returns the country's `rates`, `exemptionReasons` and `countrySettings`.
- `src/modules/tax-rules/repository.ts`: provides `taxRateRepository`, `exemptionReasonRepository` and `countrySettingRepository`. Only their `isEmpty` checks are used here.
- `src/modules/tax-rules/services/entries.ts`: provides `insertTaxRate`, `insertExemptionReason` and `insertCountrySetting`, which perform the writes.
- `src/modules/tax-rules/services/index.ts`: a graph neighbor of this file. The file's content shows no interaction with it.

## Notes
- The emptiness check and the inserts are separate steps with no visible locking. Concurrent runs could therefore both see an empty kind.
- The three kinds are seeded independently, so a run can write some kinds and skip others.
- The seeded entries are inserted without any visible error handling or rollback. A failed insert rejects the whole `Promise.all`.
