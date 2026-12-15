---
source: src/modules/inventory/tests/integration/preorder.test.ts
generated_at: 2026-12-14T12:44:31.588373+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/preorder.test.ts

## Purpose
Integration test suite for the inventory module's preorder allowance, run end to end through the service layer. It covers claiming against `backorderLimit` (not the shelf), payment stamping the queue key, a stock receipt allocating to paid holds oldest-payment-first, and what release or expiry gives back. It documents itself with `@see docs/modules/inventory-reservations.md#preorders`.

## Key elements
- **`jest.mock('@infrastructure/observability/audit', …)`**: replaces the audit port with `auditPortMock()` from `@tests/ports`. It is a replacement, not a spy.
- **`setupTestDb()`**: sets up the test database.
- **`anOrderId()`**: returns a fresh, syntactically valid order id. The id is the letter `c` followed by a 23-digit zero-padded hex counter.
- **`levelOf(productId)`**: reads `onHand`, `reserved`, `backordered` and `backorderLimit` from the stock level.
- **`preorderProduct(limit)`**: creates a product with `onHand: 0` and `allowBackorder: true`, then calls `inventoryService.setBackorderLimit`. It returns the product id.
- **`claim(productId, quantity)`**: builds a preorder line with `kind: 'backorder'`.
- **`announced()`**: returns the payloads of `PREORDER_ALLOCATED` outbox events, ordered by `_id`.
- **Test groups:**
  - `reserving a preorder`:
    - A claim uses the allowance and leaves the shelf alone.
    - A claim beyond the allowance is refused, with `shortfalls` reporting what is left.
    - A product with no allowance is refused.
    - Stock on hand does not count as preorder room.
    - The ledger movement has `backorderedDelta` set and `reason: StockMovementReason.backorder`.
    - A refused line rolls back the whole order's claims.
  - `giving a preorder claim back`: covers four paths that return the allowance and never touch `reserved`:
    - `releaseForOrder`.
    - Expiry via `runReservationSweep`, with `NODE_RESERVATION_TTL_MINUTES` set to `'0'`.
    - `releaseCommittedForOrder`.
    - A partial cancel via `releaseLinesForOrder` inside `withTransaction`.
  - `paying for a preorder`:
    - `commitForOrder` sets `status: 'committed'` and a `committedAt` timestamp.
    - Paying after stock has already arrived serves the order at once.
  - `a receipt serving the queue`:
    - `receive` allocates oldest payment first, not oldest order.
    - A short delivery splits the hold into `backorder` and `stock` items.
    - The claim becomes a real hold without making the units sellable in between, which is checked through `available`.
    - The visible part of the file ends partway through this last test.

## Relationships
- **`src/modules/inventory/services/index.ts`**: `inventoryService` is the unit under test. The methods used are `reserveForOrder`, `setBackorderLimit`, `commitForOrder`, `releaseForOrder`, `releaseCommittedForOrder`, `releaseLinesForOrder`, `receive` and `runReservationSweep`.
- **`src/modules/inventory/repository.ts`**: `reservationRepository`, `stockLevelRepository` and `stockMovementRepository` are used to assert persisted state.
- **`src/modules/inventory/events.ts`**: provides `PREORDER_ALLOCATED`.
- **`src/kernel/outbox.ts`**: `outboxEventModel` is queried for the emitted events.
- **`src/modules/inventory/audit.ts`**: `inventoryAuditActions` is imported. Its use is not visible in the shown portion.
- **`src/infrastructure/observability/audit.ts`**: mocked through `@tests/ports`.
- **`src/infrastructure/runtime/database.ts`**: provides `withTransaction`.
- **`src/infrastructure/persistence/create-repository.ts`**: provides `UNSCOPED`, which is passed as the scope argument when the movement ledger is queried.
- **`src/modules/products/tests/factories.ts`**: `createProduct` builds the test products.
- **`src/modules/products/index.ts`** and **`src/modules/products/services/index.ts`**: `productService` is imported. Its use is not visible in the shown portion.
- **`src/types/index.ts`**: provides `StockMovementReason`.
- **`tests/support/*`**: the `@tests/*` aliases (`setup-test-db`, `http` for `api`, `environment` for `withEnvironmentOverrides`, `ports`, `callers` for `callerContextAs` and `testCallerContext`) supply the test harness. `api`, `callerContextAs` and `observePort` are imported but not used in the visible part.

## Notes
- Preorder lines are expressed as `kind: 'backorder'`. After allocation, the hold's items change to `kind: 'stock'`, and any remainder stays as `backorder`.
- Receiving stock does not allocate to unpaid holds. Allocation happens at `commitForOrder` if stock has already arrived, or at `receive` for committed holds.
- Order ids from `anOrderId()` are unique only within this file, because the counter is module-local.
