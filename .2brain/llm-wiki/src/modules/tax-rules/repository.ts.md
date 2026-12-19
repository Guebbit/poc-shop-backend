---
source: src/modules/tax-rules/repository.ts
source_sha256: 8029d034e81ad909c90f8ec1fc33d751e410dcceec0ace6d2a44397951e00cf7
context_sha256: b647577966a74f390333135839d3b4df74685533ee8484d0c58da72613fc1fd7
generated_at: 2026-12-19T12:19:14.960097+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/repository.ts

## Purpose
The module's only door to its MongoDB collections. It exposes three append-only ledgers (VAT rates, exemption reasons, country settings), each typed as `AppendOnlyLedger`, so an update or a delete is a compile error. It also adds the point-in-time reads each ledger needs. Nothing outside the module imports it. Access goes through the services.

## Key elements
- `taxRateRepository`: `create` and `search` come from the base repository. It adds:
  - `isEmpty()`: true if no rate document exists.
  - `newestOf(taxClass, at)`: the newest rate of one tax class with `validFrom <= at`, or `undefined`.
- `exemptionReasonRepository`: `create` and `search` from the base. It adds:
  - `isEmpty()`: true if no reason exists.
  - `startedBy(at)`: all entries with `validFrom <= at`, newest first. The caller keeps the first entry per key.
- `countrySettingRepository`: `create` and `search` from the base. It adds:
  - `isEmpty()`: true if no setting exists.
  - `newest(at)`: the newest setting with `validFrom <= at`, or `undefined`.

## Relationships
- `src/infrastructure/persistence/create-repository.ts` supplies `createRepository` and the `AppendOnlyLedger` type. Each repository wraps `createRepository(model, { transform })` and re-exports only `create` and `search`. It uses the base's `normalize` to convert lean rows.
- `src/modules/tax-rules/model.ts` supplies the Mongoose models, the `*Document` and `*Row` types, the `apply*Transform` functions and the `NEWEST_FIRST` sort.
- The tax-rules services (`src/modules/tax-rules/services/bootstrap.ts`, `src/modules/tax-rules/services/entries.ts`, `src/modules/tax-rules/services/reads.ts`) are the consumers, going by the file's own note that "the service is the door". The file itself doesn't show which repository methods each service calls.
- `src/modules/tax-rules/tests/factories.ts`, `src/modules/tax-rules/tests/integration/bootstrap.test.ts` and `src/modules/tax-rules/tests/integration/rates.test.ts` are listed as graph neighbors. This file doesn't show how they use it.

## Notes
- Reads are "as of" queries on `validFrom <= at`, sorted with `NEWEST_FIRST`. Newer entries supersede older ones rather than overwriting them.
- `isEmpty` and the lookups query the models directly (`exists`, `findOne`, `find` with `.lean()`) and then pass the rows through `base.normalize`. `isEmpty` is the exception, since it does not normalize.
- `newestOf` and `newest` return a single row or `undefined`. `startedBy` returns every matching row, so the caller has to deduplicate.
