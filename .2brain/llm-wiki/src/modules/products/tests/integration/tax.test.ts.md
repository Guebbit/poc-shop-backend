---
source: src/modules/products/tests/integration/tax.test.ts
source_sha256: dc1b875ad28fb3cf9d55cdb359c2961d5b1ffbd75c73dcee5539062d0c75348b
context_sha256: fa91178b073daf17aba99dfe01b4525ed60c717caa34a73a6da64f756b756bb0
generated_at: 2026-12-19T12:05:58.206813+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/tax.test.ts

## Purpose
Integration tests for `resolveTaxRate`, the single place that decides which VAT rate a product gets. The tests check that the rate comes from the shop's dated entry for the product's tax class, read as of today. They also check that a class with no entry in force is refused with an error and not priced at zero.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `dayFromNow(days)`: local helper that returns the shop's midnight for a day `days` from today. It is built from `shopDayOf` and `startOfShopDay`.
- `describe('resolveTaxRate')`: seeds the starting rates in `beforeEach` with `seedStartingRates`. Its tests check that:
  - An undefined tax class resolves to the standard rate.
  - Each of `standard`, `reduced`, `second_reduced` and `super_reduced` resolves to its own `startingRate`.
  - The four rated classes all get different rates (a set of 4 distinct values).
  - `'zero'` resolves to `0` and needs no entry of its own.
  - With two `standard` entries, one valid from today at 0.25 and one valid in two days at 0.3, the result is 0.25. A newer entry applies once its day has come, and a future one is ignored.
- `describe('resolveTaxRate with no rate in force')`: runs with no seeding. It checks that:
  - A class nobody has set up rejects with `/No VAT rate is in force/`.
  - A class whose only entry starts three days from now rejects with the same error.

## Relationships
- `../../tax` (`src/modules/products/tax.ts`): provides `resolveTaxRate`, the function under test.
- `@modules/tax-rules/tests/factories` (`src/modules/tax-rules/tests/factories.ts`): provides `seedStartingRates`, `startingRate` and `addRate`. The doc comment says the seeded values are the ones `tax-rules:bootstrap` writes.
- `@modules/shop` (`src/modules/shop/index.ts`): provides `shopDayOf` and `startOfShopDay` for computing shop-day dates. `src/modules/shop/service.ts` is a related neighbor, but this file doesn't import it directly.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb`.

## Notes
- The second `describe` block deliberately has no `seedStartingRates`, so the database holds no rates in it.
- Dates are built with the shop's day helpers, not raw `Date` arithmetic, so "today" matches the shop's own day boundary.
