---
source: src/modules/inventory/tests/integration/preorder.test.ts
generated_at: 2026-12-15T06:15:21.885299+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/preorder.test.ts

## Purpose
Integration test suite for the inventory module's preorder allowance, exercised end to end through the service layer (`inventoryService`, `productService`) against a real test DB. It covers claiming against `backorderLimit` (not the shelf), payment stamping the queue key, receipts allocating oldest payment first, and what release or expiry gives back. It references `docs/modules/inventory-reservations.md#preorders`.

## Key elements
- **Audit port mock**: `jest.mock` replaces `@infrastructure/observability/audit` with `auditPortMock()` from `@tests/ports`, rather than spying on it. `setupTestDb()` sets up the database.
- **Helpers**
  - `anOrderId()`: returns a unique, syntactically valid order id (the letter `c` followed by a 23-digit zero-padded hex counter).
  - `levelOf(productId)`: returns `onHand`, `reserved`, `backordered` and `backorderLimit` from `stockLevelRepository`.
  - `preorderProduct(limit)`: creates a product with `onHand: 0` and `allowBackorder: true`, then calls `setBackorderLimit`.
  - `claim(productId, quantity)`: builds a `kind: 'backorder'` line.
  - `announced()`: reads `PREORDER_ALLOCATED` payloads from the outbox in `_id` order.
- **Test groups**
  - *Reserving a preorder*:
    - A claim raises `backordered` and leaves `onHand` and `reserved` unchanged.
    - Over-limit claims are refused with `shortfalls` reporting `quantityAvailable`.
    - A product with no allowance is refused.
    - Stock on hand is not preorder room.
    - The ledger movement has `reason: backorder` and `backorderedDelta`.
    - A claim is rolled back if another line in the same order is refused.
  - *Giving a claim back*:
    - Release, reservation sweep expiry (TTL overridden to `0`), and `releaseCommittedForOrder` all restore the allowance.
    - A partial `releaseLinesForOrder` inside `withTransaction` leaves the remaining backorder item.
  - *Paying*:
    - `commitForOrder` sets status `committed` and `committedAt`.
    - If stock arrived while the hold was unpaid, committing serves it immediately.
  - *Receipt serving the queue*:
    - `receive` allocates oldest payment first, not oldest order.
    - A short delivery splits the hold into `stock` and `backorder` items, and the event reports `waiting`.
    - The claim becomes a real hold without making units sellable (`available` is 0).
    - The visible content cuts off partway through this group.

## Relationships
- **Services**: calls `inventoryService` from `../../services` (`reserveForOrder`, `releaseForOrder`, `commitForOrder`, `releaseCommittedForOrder`, `releaseLinesForOrder`, `receive`, `setBackorderLimit`, `runReservationSweep`).
- **Repositories**: `reservationRepository`, `stockLevelRepository` and `stockMovementRepository` from `../../repository` are used for state assertions. `UNSCOPED` from `create-repository` is passed as the scope argument when querying the stock movement ledger.
- **Events and outbox**: `PREORDER_ALLOCATED` from `../../events` is queried through `outboxEventModel` from `@kernel/outbox`.
- **Database**: `withTransaction` from `@infrastructure/runtime/database`.
- **Audit**: the `@infrastructure/observability/audit` port is mocked. `inventoryAuditActions` from `../../audit` is imported, and its use lies beyond the visible content.
- **Products**: `createProduct` from the products test factories creates fixtures. `productService` from `@modules/products` is imported.
- **Test support**: `@tests/setup-test-db`, `@tests/http` (`api`), `@tests/environment` (`withEnvironmentOverrides`), `@tests/ports` (`observePort`, `auditPortMock`) and `@tests/callers` (`callerContextAs`, `testCallerContext`).
- **Types**: `StockMovementReason` from `@types`.

## Notes
- Preorder claims are checked against `backorderLimit` only, so a product with 50 on hand and a limit of 2 still refuses a claim of 3.
- Order ids must be syntactically valid, which is why `anOrderId()` formats a fixed-width hex counter.
- In the visible part, `api`, `productService`, `observePort`, `callerContextAs`, `auditPort` and `inventoryAuditActions` are imported but not used.
