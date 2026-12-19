---
source: src/modules/tax-rules/tests/factories.ts
source_sha256: d8d914c30b17e57ac48efaaaefda460f162a583779a33742593d5f0c6709cce6
context_sha256: d9be02bd91eff76d0245b252f65b304216b9bbe3e9370d1a6f8fc5f07adb73f4
generated_at: 2026-12-19T12:20:41.538054+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/tests/factories.ts

## Purpose
Test-only helpers for building tax rates in the database during tests. They write rates directly through the repository, so they can bypass rules a service enforces (for example, a start day in the past, and no audit row). The file is reachable at `@modules/tax-rules/tests/factories` and is deliberately not exported from the module barrel.

## Key elements
- `dayFromToday(days)`: returns a shop-calendar date as `YYYY-MM-DD`, counted from today. It counts from noon UTC of today's shop day, so a 23- or 25-hour day can't land on the wrong date. Negative values give past days.
- `startingRate(taxClass)`: returns the decimal starting rate for a class from the defaults file for the shop's country, with no database access. `'zero'` returns `0`. It throws if the defaults file has no rate for the class.
- `seedStartingRates()`: writes the default rates, created by `'system'` and with no audit row, only if the repository is empty. It is safe to call again.
- `RateOverrides`: the input type for `addRate`. It has `taxClass` (any `VatClass` except `'zero'`) and `rate`. It also has optional `validFrom`, which defaults to the start of today's shop day, and `createdAt`, which defaults to now. A test can pin `createdAt` to order two entries on the same day.
- `addRate(overrides)`: creates a single rate entry directly in the collection, with `createdBy: 'system'`, and returns the stored `TaxRateDocument`.

## Relationships
- Depends on `@modules/shop` (`shopCountry`, `shopDayOf`, `startOfShopDay`), `../defaults` (`defaultsFor`), `../repository` (`taxRateRepository`), and the `TaxRateDocument` and `VatClass` types from `../model` and `../services`.
- Used by integration and contract tests in the cart module (checkout, backorder, preorder, stock, merge, service, API contract and others). It is also used by tests in the addresses and delivery modules, which need rates in place when an order is placed.
- The module header names two consumers outside this file's neighbor list: `checkoutAs` and `journey-orders` seed the starting rates themselves, and `orders/tests/factories` reads `startingRate` to build a line without a database.

## Notes
- `setupTestDb` wipes every collection before each test. A flow that places an order must therefore seed rates: `checkoutAs` and `journey-orders` do it automatically, and a test that places an order another way must call `seedStartingRates()`.
- `addRate` does not call the service layer, so it applies none of the service's validation and writes no audit entry.
