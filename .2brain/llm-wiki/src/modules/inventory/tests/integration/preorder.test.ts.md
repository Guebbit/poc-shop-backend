---
source: src/modules/inventory/tests/integration/preorder.test.ts
source_sha256: 5c1a5cd7142bf12215f6aeb651b62b2894ea1b7da4f16cf6c9c45bb9f9fc3a90
context_sha256: b88154b021e79e373d8813c5e4eece812de9b92b2f1fa8906fbd9da76ed5ae8a
generated_at: 2026-12-19T11:32:34.764877+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/preorder.test.ts

## Purpose
Integration test suite for the preorder allowance in the inventory module. It exercises the behavior through the service entry points (`inventoryService`): claiming against `backorderLimit` rather than the shelf, the payment that stamps the queue key, a receipt that allocates oldest payment first, and what release or expiry gives back. It refers to `docs/modules/inventory-reservations.md#preorders`.

## Key elements
- **Audit port mock**: `jest.mock` replaces `@infrastructure/observability/audit` with `auditPortMock()` from `@tests/ports`. `setupTestDb()` sets up the database.
- **Helpers**
  - `anOrderId()` returns a unique, syntactically valid id (a leading letter plus a fixed-width 23-digit hex counter) from a counter.
  - `levelOf(productId)` returns `onHand`, `reserved`, `backordered` and `backorderLimit` for a product's stock level.
  - `preorderProduct(limit)` creates a product with `onHand: 0` and `allowBackorder: true`, then calls `setBackorderLimit`.
  - `claim(productId, quantity)` builds a line with `kind: 'backorder'`.
  - `announced()` reads the payloads of `PREORDER_ALLOCATED` events from the outbox, ordered by `_id`.
- **`describe('reserving a preorder')`**
  - A claim raises `backordered` and leaves `onHand` and `reserved` alone.
  - A claim beyond the allowance is refused, with a shortfall reporting `quantityAvailable`.
  - A product with no allowance refuses a preorder.
  - Stock on hand does not count as preorder room.
  - The ledger records `StockMovementReason.backorder` with `backorderedDelta`.
  - A refused line elsewhere in the order rolls back the claim.
- **`describe('giving a preorder claim back')`**
  - `releaseForOrder`, expiry through `runReservationSweep` (with `NODE_RESERVATION_TTL_MINUTES: '0'`), and `releaseCommittedForOrder` each return the allowance.
  - `releaseLinesForOrder`, run inside `withTransaction`, does a partial remainder cancel. It leaves a hold item of quantity 1 and kind `backorder`.
- **`describe('paying for a preorder')`**
  - `commitForOrder` sets status `committed` and a `committedAt` timestamp.
  - If stock arrived while the hold was unpaid, committing serves the order at once. It converts the claim to `reserved` and emits an allocation event with `waiting: 0`.
- **`describe('a receipt serving the queue')`**
  - Allocation goes to the oldest payment, not the oldest order. Allocated items become `kind: 'stock'`.
  - A short delivery splits the line into `stock` and `backorder` items, and the event reports `waiting: 1`.
  - Allocated units do not become sellable. A test checks that `available` is 0.

## Relationships
- `src/modules/inventory/services/index.ts` provides `inventoryService`, the system under test. Its calls are `reserveForOrder`, `releaseForOrder`, `commitForOrder`, `releaseCommittedForOrder`, `releaseLinesForOrder`, `receive`, `runReservationSweep` and `setBackorderLimit`.
- `src/modules/inventory/repository.ts` supplies `reservationRepository`, `stockLevelRepository` and `stockMovementRepository` for state assertions. `UNSCOPED` from `src/infrastructure/persistence/create-repository.ts` is passed as the scope argument when the movement ledger is searched.
- `src/kernel/outbox.ts` supplies `outboxEventModel`, and `src/modules/inventory/events.ts` supplies `PREORDER_ALLOCATED`. Together they are used to assert emitted events.
- `src/infrastructure/runtime/database.ts` supplies `withTransaction`.
- `src/modules/products/tests/factories.ts` supplies `createProduct`. `productService` is imported from `src/modules/products/index.ts`.
- `src/types/index.ts` supplies `StockMovementReason`.
- `src/infrastructure/observability/audit.ts` is the audit port that the test replaces with a mock.
- Test support from `@tests/*` (`tests/support/environment.ts`, `tests/support/callers.ts`, `tests/support/api.ts`) covers the DB setup, environment overrides, the audit port mock, `testCallerContext` and `callerContextAs`.
- `src/modules/inventory/audit.ts` (`inventoryAuditActions`), `observePort`, `api` and `auditPort` are imported. In the visible portion they are not used in the tests.

## Notes
- Order ids must be unique and well-formed, because holds are keyed by order id.
- A receipt only allocates to paid (committed) holds. A receipt that arrives while a hold is unpaid allocates nothing.
- Part of the file is not shown here, so this page covers only the tests above.
