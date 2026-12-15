---
source: src/modules/payments/tests/integration/transfer-reference-filter.test.ts
source_sha256: fa90a7eefce68ea950e2eac1f1ee039b8e05eb03ee510c046626b5e3fbad50f3
context_sha256: df6c93136f15a0c8d65387e397373ecc4072a21dca597413943fdfe9a6ede38e
generated_at: 2026-12-14T13:46:28.565184+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/transfer-reference-filter.test.ts

## Purpose
Integration test for the staff payment list's `transferReference` filter (`src/modules/payments/services/list.ts`) and the offline endpoint (`src/modules/payments/services/offline.ts`) that the filter feeds. It checks that a bank-transfer payment's reference finds its own payment, whatever the spacing and case. It also checks that mistyped or unmatched input finds nothing, and that the order the filter names is the one the existing offline endpoint settles, with no new settlement code in between.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `orderIdsFor(transferReference)`: helper that calls `paymentService.listPayments({ transferReference }, asAdmin())` and returns the row `orderId`s as strings. The rows hold ObjectIds, so they are compared as text.
- `describe('the transferReference filter')` cases:
  - A payment's own RF reference finds its order.
  - A reference grouped in 4-character chunks with spaces and lowercased still finds the order.
  - A raw ObjectId finds nothing.
  - A one-character typo, which changes the last character, finds nothing.
  - A well-formed reference built with `buildReference` for a random ObjectId that has no payment finds nothing. This is the "miss" path, separate from checksum rejection.
  - Input that is not a reference (`'not-a-reference'`) returns an empty page with `meta` containing `totalItems: 0` and `totalPages: 0`.
- `describe("filter then settle — the admin's two-step flow")`: takes the order id from the filter, calls `paymentService.recordOfflinePayment(orderId, { method: 'bank_transfer', reference: 'bank statement line 42' }, callerContextAs('admin'))`, and expects `success` to be true and the stored order's status to be `'paid'`.

## Relationships
- `src/modules/payments/tests/factories.ts`: `transferOrder()` creates an order with a bank-transfer payment and returns `{ order, reference }`.
- `src/modules/orders/tests/factories.ts`: `readOrder()` loads the stored order to check its status after settlement.
- `src/modules/payments/services/index.ts`: provides `paymentService`, with `listPayments` and `recordOfflinePayment`, which are the code under test.
- `src/modules/payments/domain` (`index.ts`, re-exporting `transfer-reference.ts`): `buildReference` produces a valid reference for the orphan case.
- `tests/support/callers.ts`: `asAdmin()` and `callerContextAs('admin')` supply the caller context.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.

## Notes
- The typo test replaces the last character with `'0'`, or with `'1'` if it already ends in `'0'`, so the changed reference always differs from the original.
