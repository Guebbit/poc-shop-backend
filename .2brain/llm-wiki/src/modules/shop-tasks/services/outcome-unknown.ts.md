---
source: src/modules/shop-tasks/services/outcome-unknown.ts
source_sha256: 6ced75db142067cd45a287656e23e36cef401e8ca039a3302543b4e0e709a653
context_sha256: 9c64f695a6badbe012342a8c7c36c7f410c36fde349e2092fc48c9d8d9db4f35
generated_at: 2026-12-14T14:10:54.159739+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/services/outcome-unknown.ts

## Purpose
Produces the staff notice for a "do-not-retry" write (refund, ship, stock movement) whose outcome is unknown: it started, never reported back, and was not re-run. The idempotency ledger detects the stuck key and calls the sink this module registers. The module names the subject in words (order number or product name) and notifies the relevant staff once per stuck key.

## Key elements
- `tellOutcomeUnknown(facts)`: the exported entry point. It takes `OutcomeUnknownFacts` from the ledger and returns `Promise<void>`. It never rejects: failures are logged, so the client's 409 does not wait on or fail because of the notice.
  - An unknown operation is logged as an error and nothing is sent.
  - If the subject no longer exists, it logs an error and sends nothing.
  - Otherwise it calls `notificationsService.notifyStaff` with:
    - code `shop-tasks.staff.outcome-unknown`
    - params `operation`, `subjectId`, `subjectName` and `since` (ISO string)
    - route `SHOP_STAFF_ROUTES['shop-tasks.staff.outcome-unknown']`
    - target set `[telling.set]`
    - link `PAGES[telling.page]` with `{ id: subjectId }`
    - `dedupeKey` `outcome-unknown:${recordId}`
- `OPERATIONS`: a table keyed by `refund`, `ship`, `receive-stock` and `adjust-stock`. Each entry gives the permission set to notify, the page (`order` or `inventory`), and a `name` resolver.
  - `refund` notifies `PaymentRefunding`. It resolves the order via `paymentService.orderIdOf`.
  - `ship` notifies `DeliveryManagement`. It resolves the order via `deliveryService.orderIdOfFulfillmentOrder`.
  - `receive-stock` and `adjust-stock` notify `InventoryManagement`. They resolve the product via `productNamed`.
- `orderNamed` / `productNamed`: look up the order (`orderNumber`) or product (`title`) through `orderService` / `productService.findManyByIds`. They return `undefined` if the subject is missing.
- `isKnownOperation`: a type guard that uses `Object.hasOwn(OPERATIONS, ...)`.
- `NamedSubject`, `OperationTelling`, `OutcomeUnknownOperation`: internal types.

## Relationships
- `src/infrastructure/http/middlewares/idempotency.ts`: the source of the `OutcomeUnknownFacts` type. Its ledger finds the stuck key and calls the sink this module registers. The operation names match what routes pass to `requireIdempotencyKey`.
- `src/infrastructure/adapters/logger.ts`: used for error logging.
- `src/modules/payments/index.ts`, `src/modules/delivery/index.ts`, `src/modules/orders/index.ts` and `src/modules/products/index.ts`: provide the lookups that resolve a subject to a named order or product.
- `src/modules/notifications/index.ts`: provides the `notificationsService` whose `notifyStaff` delivers the notice.
- `src/modules/shop-tasks/staff-routing.ts`: supplies `SHOP_STAFF_ROUTES` and `PAGES`.
- `src/modules/shop-tasks/services/index.ts`: a neighbor in the dependency graph. The file shown does not say how it is used there.

## Notes
- Deduplication is by `recordId`, so each stuck key is notified once.
- Each operation's permission set is the one that holds the route's own key.
- Adding a new do-not-retry operation requires a new `OPERATIONS` entry. Without one, the notice is skipped and only an error is logged.
