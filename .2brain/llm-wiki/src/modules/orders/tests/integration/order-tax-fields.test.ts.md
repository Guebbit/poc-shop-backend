---
source: src/modules/orders/tests/integration/order-tax-fields.test.ts
source_sha256: 95b2c11220900ace1072b626afab76eb24bd1526c7ebee0bde650ba60d5e0dc9
context_sha256: bc0d70136131d6c2aaa9d20a2786e65d207674f0a58aa32d1cd93a8dcd89ea53
generated_at: 2026-12-19T11:47:58.025968+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/order-tax-fields.test.ts

## Purpose
Integration tests for the VAT fields returned by `GET /orders/{id}`: line-level tax fields, order-level totals, the tax summary, and the shipping tax. It also checks that checkout stores the standard tax rate in force at that moment. The invoice document's own VAT table is tested elsewhere (`invoicing`'s `emails.test.ts`).

## Key elements
- `freeSample()` creates a product priced `0.00`, so a shipped order has no valued line for shipping to follow.
- `taxedLine(productId, price, taxRate)` builds an order line with a frozen `taxRate` and quantity 2. It mimics what `freezeOrderLines` produces at checkout.
- Test: **publishes netTotal/taxTotal and every line tax field.** A 19.90 × 2 line at 0.22 should give `taxRate` 0.22, `taxAmount` 7.18, `netAmount` 32.62, `netTotal` 32.62 and `taxTotal` 7.18.
- Test: **shipping on a free-only order.** With `shippingCost` 5.00 and frozen `standardTaxRate` 0.22, the response should have `taxTotal` and `shippingTaxAmount` of 0.90. `taxSummary` should be a single 0.22 row (net 4.10, tax 0.90, gross 5.00). `standardTaxRate` must not appear in the response body.
- Test: **later rates don't change an existing order.** After `addRate` adds a future-dated 0.25 rate and a current 0.30 rate, the order still returns the 0.22 figures.
- Test: **checkout stores today's standard rate.** With a 0.25 standard rate added, `orderService.create` is called, and the stored order read through `orderRepository.findById` has `standardTaxRate` 0.25.

## Relationships
- `@modules/orders/tests/factories` supplies `createOrder`, `toOrderItem` and `orderRepository`. These are used to seed orders directly and to read back the stored order.
- `../../services` (`orderService`) is called to place an order through the real checkout path.
- `@modules/products/tests/factories` supplies `createProduct`.
- `@modules/tax-rules/tests/factories` supplies `addRate` and `dayFromToday`. They are used to set up tax rates in force or in the future.
- `@modules/shop` supplies `startOfShopDay`, which sets the `validFrom` of the future rate.
- `@tests/http` supplies `api` and `authenticateAs`. `@tests/callers` supplies `callerContextAs`, and `@tests/response` supplies `asSuccess`.
- `@tests/setup-test-db` provides the test database via `setupTestDb()`. `@tests/contract` is imported for its side effects.

## Notes
- Responses are checked as strings with two decimals (e.g. `'7.18'`), not numbers. Rates are numbers.
- The frozen `standardTaxRate` is used only to compute the breakdown, and it is deliberately not part of the response contract.
- For a free-only order, shipping is treated as its own service at the order's frozen standard rate. Its VAT goes into that rate's `taxSummary` row and into `shippingTaxAmount`.
