---
source: src/modules/returns/tests/integration/order-actions-parity.test.ts
source_sha256: 5f21abc631537342ef83915013515b37d8492536123fccadd3a9a33e6752ccf3
context_sha256: 9a79821620289e5889eb9d7faa4bdeabef1ffd806558760f1a15b14f85f4f790
generated_at: 2026-12-14T14:06:48.278828+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/integration/order-actions-parity.test.ts

## Purpose
An integration test that checks the `OrderActions` capability flags returned with an order (what a client renders as buttons) agree with what the real HTTP endpoints accept. For each role × order status × act, the flag must be `true` exactly when the endpoint answers 2xx. It exists so a client never shows a button that fails, or hides one that would work.

## Key elements
- `setupTestDb()` and a `beforeEach` that calls `registerCheckoutModules([paymentsModule, returnsModule])` to boot the app with those modules.
- `ROLES` (customer, admin, manager, warehouse, support) and `STATUSES` (all six `OrderStatus` values): the sweep axes.
- `signedIn()`: authenticates every role. The `customer` is the order owner. The staff roles do not own the order, so a `true` flag for them rests on their permissions, not ownership.
- `orderIn(owner, status, kind)`: builds a fresh order via factories. `kind` is `ordinary`, `mixed` (includes a `noWithdrawal` product) or `bespoke-only`. `shipped`/`delivered` orders are created as `processing` and then moved with `carryOrderTo`. `paid`/`processing` orders get their fulfillment orders via `fulfillmentOrdersOf`.
- `actionsFor(caller, orderId)`: `GET /orders/:id` and returns `body.actions`, or `undefined` if the caller can't read the order (non-200).
- `whyBlocked(caller, orderId)`: returns `actions.withdrawBlocked`.
- `ACTS` / `Act`: for each plain-boolean flag, the flag reader and the request that exercises it:
  - `cancel`: `POST /orders/:id/cancel`
  - `process`: `POST /orders/:id/process`
  - `withdraw`: `POST /returns`
  - `pay`: `POST /payments`
  - `delete`: `DELETE /orders/:id`
  - `hardDelete`: `DELETE /orders/:id?hardDelete=true`
  - `recordPayment`: `POST /orders/:id/payments`
- `accepted()`: treats a 2xx status as the door opening.
- Tests, in the `describe` block "the button and its door agree":
  - One `it.each(ACTS)` sweep over every role and status.
  - A separate override sweep over role × status × destination, comparing `overrideStatus.includes(to)` with `POST /orders/:id/override-status`.
  - A withdraw sweep for the buyer across order kinds and the statuses pending, paid and processing.
  - A check that `withdrawBlocked` is `'all_excluded'` for the buyer on a paid bespoke-only order, and `undefined` for the buyer on a canceled order and for all staff.

## Relationships
- `tests/support/setup-test-db.ts`, `tests/support/checkout-modules.ts` and `tests/support/http.ts` (imported through the `@tests/*` aliases): provide the DB setup, module registration, and the `api` and `authenticateAsRole` helpers. `tests/support/api.ts` is a listed neighbor, but this file does not import it directly.
- `src/modules/products/tests/factories.ts` (`createProduct`), `src/modules/orders/tests/factories.ts` (`createOrder`, `forceOrderStatus`, `toOrderItem`) and `src/modules/delivery/tests/factories.ts` (`carryOrderTo`, `fulfillmentOrdersOf`): build the fixture orders.
- `src/modules/payments/module.ts` and `src/modules/returns/module.ts`: registered into the app under test, so the `/payments` and `/returns` endpoints exist.
- `src/types/index.ts`: supplies `OrderStatus` and the `OrderActions` type.

## Notes
- Every cell gets its own freshly created order, because the endpoints write.
- Each sweep also asserts `bothOpen > 0`. Without it, a sweep where both sides always say "no" would pass vacuously.
- Disagreements are collected into a list and compared against `[]`, so a failure lists every mismatching cell.
- Two edges are deliberately not swept (documented in the file header):
  - A mixed `processing` order whose eligible groups are already canceled keeps its withdraw button, and a second withdrawal returns 409 `RETURN_NOTHING_TO_CANCEL`.
  - The canceled order with a late transfer is the payment's flag, covered in `src/modules/payments/tests/integration/transfer.test.ts`.
- The header links to `docs/modules/returns.md#the-withdrawal-button`.
