---
source: tests/integration/checkout-money-reconciliation.test.ts
source_sha256: 0d52eca599437f2cce9a937db74a6bfe44ca932941157d59c5d099734cbad498
context_sha256: 983e19e3fed91c2761ec29c1857635607991fdeae27148db49bf8af2698761fc
generated_at: 2026-12-14T15:34:27.306208+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/checkout-money-reconciliation.test.ts

## Purpose
Integration test asserting that one basket produces the same amount, to the last minor unit, at three HTTP doors: the cart view (`GET /cart`), the order created by `POST /cart/checkout`, and the payment intent from `POST /payments`. It complements the pure property suite in `src/modules/delivery/tests/unit/money-reconciliation.property.test.ts` by catching places where a number is assembled a second time. Expected values come from an independent integer-minor-unit oracle in the test, not from the code under test.

## Key elements
- `RUN` — fast-check config with a fixed seed (`20_261_005`), `numRuns` from `PROPERTY_RUNS_WITH_DATABASE`, and `endOnFailure: true`.
- `BasketLine`, `Case`, `Prices`, `Shopper` — types for a basket line, a named table row, the three observed prices, and an authenticated shopper.
- `SHIPPING` — the shipping rules mirrored in the test: standard is flat 5 and free at or above `100.00`, express is flat 15, pickup is 0.
- `newShopper()` — authenticates a user and gives them an address.
- `minorUnitsOf(price, exponent)` — converts decimal text to minor units from the digits, rounding half up, with no float arithmetic.
- `expectedMinor(...)` — the oracle. It rounds each unit to a minor unit, multiplies by quantity, then adds shipping priced on the lines' decimal total.
- `spelled(minor, exponent)` — formats minor units as the wire's decimal string by moving digits, never dividing.
- `expectedPrices(...)` — derives the expected total, items total and shipping strings.
- `priceThroughHttp(shopper, lines, method, canceller?)` — creates products, adds them to the cart, sets the shipping method, then reads the cart, checks out and creates the payment intent. It then cancels the unpaid order so the shopper stays under the open-order limit.
- `expectReconciled(prices, expected)` — asserts the order and intent against the expected total, and the cart's `itemsTotal` and `shippingCost` against their expected parts.
- `EUR_CASES` — a table of edge cases at 2 decimal places:
  - float drift
  - tenths
  - just under, and exactly on, the free-shipping line
  - express on odd cents
  - sub-cent prices
  - a free item
- Tests:
  - an `it.each` over `EUR_CASES`
  - a fast-check property over generated baskets (1–3 lines, whole-cent and sub-cent prices, any shipping method)
  - two JPY tests (exponent 0) run under `NODE_DEFAULT_CURRENCY: 'JPY'`, one of whole yen and one of per-unit fractional-yen rounding

## Relationships
- `tests/support/http.ts` supplies `api()` and `authenticateAs()`, used for all requests and for logging in the shopper and the admin.
- `tests/support/checkout-as.ts` supplies `checkoutAs(bearer)`, which performs the checkout call.
- `tests/support/setup-test-db.ts` is called once at module level via `setupTestDb()`.
- `tests/support/environment.ts` supplies `withEnvironmentOverrides`, used to switch the currency to JPY.
- `tests/support/knobs.ts` supplies `PROPERTY_RUNS_WITH_DATABASE`, the run count for the property test.
- `src/modules/addresses/tests/factories.ts` supplies `giveAddress`, and `src/modules/products/tests/factories.ts` supplies `createProduct`.

## Notes
- The property test reuses a single shopper across baskets. A shopper's own cancels pause their checkout (purchase hold), so the admin's bearer is passed as `canceller`. Table cases use a fresh shopper each time and the default self-cancel.
- Each basket leaves an unpaid order, which is cancelled to stay under `CART_OPEN_ORDER_LIMIT_REACHED`.
- The factory writes sub-cent prices that the API would refuse, on purpose, to check that the three views still agree.
- `SHIPPING` duplicates the rules from `src/modules/delivery/domain/rates.ts`, so a change to the real rates needs a matching change here.
- The order and intent amounts are compared with `toBe` to the same string, so those wire values must be the same type as the expected string, not a number.
