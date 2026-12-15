---
source: src/modules/products/tests/unit/availability-conformance.test.ts
source_sha256: f6f7bbdec90e823ba7d031338cb5b73e415c8c08486c9c44ce1a6ea9e9772520
context_sha256: caa9370d918fc77cc72f2589e64c268df54b6f9350887af6d3632a095838f9fa
generated_at: 2026-12-14T13:58:09.646507+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/unit/availability-conformance.test.ts

## Purpose
A conformance test that runs the shared YAML cases in `src/modules/products/cases/availability.cases.yaml` against `availabilityOf`. The header comment says the PHP twin's availability rule must answer the same cases identically, so this file checks the TypeScript implementation against the same fixtures.

## Key elements
- `NOW`: fixed instant `2026-10-12T10:00:00.000Z`, used as the time every case is judged at.
- `PROMISE_DAYS` (30): days promised when a backorder names no restock date. It is passed to `availabilityOf` as the last argument.
- `instant`: Zod schema that turns an ISO string into a `Date`.
- `availabilityCase`: Zod schema that extends `caseBase`. Each case has three parts, and all three objects are strict, so unknown keys are rejected:
  - `terms` holds the product settings: `active`, `purchasable`, `deleted`, `releaseDate`, `allowBackorder` and `restockDate`. All are optional.
  - `counts` holds `available` (an integer, at least 0) plus optional `backorderLimit` (which can be null) and `backordered`.
  - `expect` holds `availability` (one of `in_stock`, `out_of_stock`, `preorder` or `backorder`), plus optional `availabilityDate` and `quantityAvailable`.
- `describeCases('products/availability', availabilityCase, fn)`: registers one test per case. Each test calls `availabilityOf(settings, counts, NOW, PROMISE_DAYS)` and checks the result with `toEqual(expected)`.

## Relationships
- `src/modules/products/domain/availability.ts`: provides `availabilityOf`, the function under test.
- `tests/support/cases.ts`: imported through the `@tests/cases` alias. It provides `caseBase` and `describeCases`, which load and run the cases.

## Notes
- The `deleted` boolean in `terms` is not passed through as-is. The test removes it and, when it is true, adds `deletedAt: NOW` to the settings object. `availabilityOf` therefore receives a timestamp, not a flag.
- `expect` is renamed to `expected` in the callback, so it doesn't shadow the test framework's `expect`.
- Because the schemas are strict, adding a new field to the YAML cases needs a matching change to `availabilityCase`.
