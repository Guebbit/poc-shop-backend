---
source: src/modules/account/tests/contract/shop.contract.test.ts
source_sha256: a03fcd41bc038133b788cc08c2bb13b17a765bd27f2053ecd45d7ffe3cca1899
context_sha256: 2579b06cc48e3aac6871ca054fb759de0490489e1a9fe69683021a38e1771eac
generated_at: 2026-12-14T11:45:42.809494+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/contract/shop.contract.test.ts

## Purpose
Contract tests for the parts of `/account` that reach into the shop: the orders and payments in the personal-data export, and the address snapshot a checkout carries. It is kept separate from the rest of the `/account` contract so that removing the shop only requires deleting this file.

## Key elements
- `setupTestDb()` and an `afterEach` that awaits `settleInlineExports()` and then `emptyFileSandbox`. Exports are built in the background and written to a sandbox, so each test waits for that to finish and then cleans up.
- `EXPECTED_EMPTY_SECTIONS`: the sorted list of export sections the rich seed leaves empty. It is currently `[]`, so any newly empty section gets noticed.
- `EXPORTED_SESSION_KEYS`: the only metadata keys an exported session may carry (`id`, `createdAt`, `expiration`, `lastUsedAt`, `device`). It guards against credentials leaking.
- `describe('POST /account/export')` has four tests:
  - Own data across collections: profile, orders, payments (including `orderId`) and sessions. The request returns 202 and the download returns 200. Sessions must be metadata only.
  - No `null` anywhere in an account with data in every section, checked with `nullPathsIn`. It also asserts that the set of empty sections equals `EXPECTED_EMPTY_SECTIONS`. The seed covers addresses, notifications, orders, payments, shipped orders, returns, notes, system tasks, a held fulfillment order, cart, wishlist, stock alerts, API keys and tasks.
  - Invoice, credit note and cart line each carry exactly their documented fields. The invoice and credit note expose `currency`, `grandTotal`, `issuedAt`, `number` and `orderId`. The cart is `[{productId, quantity}]`.
  - A shipment (with `trackingCode` `TRK-CARRIED01`) and a held fulfillment order (with `holdNote`) both appear in the export.
- `describe('the address book at checkout')`: has a `HOME` address fixture and a "checkout carries the snapshot the contract declares" test. It posts to `/account/addresses` and fills the cart. The visible content stops partway through this test.

## Relationships
- `../../services/export` supplies `settleInlineExports`.
- `./support` supplies `loginWithCookie`.
- `src/modules/access` (`accessService`, `DEPLOYMENT_TENANT_SLUG`) is used to `ensureTenant` for the deployment before the all-sections export.
- `src/modules/payments` (`paymentService`) creates and confirms payment intents. `refundOrderPayment` comes from the payments test factories.
- `src/modules/invoicing` (`invoicingService`) is polled with `eventually` for `findInvoiceForOrder` and `findCreditNotesForOrder`.
- `src/modules/delivery` (`deliveryService`) and the delivery test factories (`carryOrderTo`, `fulfillmentOrdersOf`) set up shipments and held fulfillment orders.
- Test factories from `addresses`, `notes`, `notifications`, `orders`, `tasks` and `products` seed the data.
- `src/infrastructure/http/response.ts` supplies the `ResponseSuccess` type, used to cast the result of `createIntent`.
- Shared helpers under `@tests/*` supply the HTTP client and auth, the export download, the contract setup, `eventually` and `nullPathsIn`.

## Notes
- Importing `@tests/contract` registers the shared contract `afterEach`. The comments say it also catches `null` values, and the null test exists to name the offending path.
- Payment assertions depend on `paymentService.findOwnPaymentsForExport` (in `src/modules/payments/services/retention.ts`). Per the comments, this test is the only one that exercises its pagination read.
- Invoice and credit-note creation happen asynchronously, so the tests poll with `eventually`. Payments are confirmed with `pm_card_visa`, which the comments call the fake PSP's "always succeeds" reference.
