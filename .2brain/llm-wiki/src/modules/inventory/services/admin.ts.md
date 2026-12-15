---
source: src/modules/inventory/services/admin.ts
source_sha256: 6b31d54c5cd9efaaf26417743ab4741fc40866be3cd4e33cfa282847221b6ab2
context_sha256: d432b5ff0e1f471413e438cd3da9ceb29c742b83e8e5ec81973fbada37892bf8
generated_at: 2026-12-14T12:40:15.682585+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/services/admin.ts

## Purpose
Implements the operator's own stock writes for the inventory module: receiving a delivery, adjusting stock after a stocktake, and setting a product's backorder limit. Each write checks that the product exists, applies the change, audits it, and returns the fresh inventory level as a success or reject response.

## Key elements
- **`receive(productId, quantity, note, context)`**: Records a supplier delivery with reason `StockMovementReason.receive`. It always allocates to waiting paid preorders. It returns the updated `InventoryLevel`, or 404 if the product is unknown. Audited as `ADMIN_STOCK_RECEIVED`, with metadata `{ quantity, onHand }`.
- **`adjust(productId, delta, note, context)`**: A signed stocktake correction with reason `StockMovementReason.adjust`. It allocates only when `delta > 0`. It returns 404 for an unknown product, or 409 with `ERROR_CODES.INVENTORY_BELOW_RESERVED` if the correction would drop below reserved units. Audited as `ADMIN_STOCK_ADJUSTED`, with metadata `{ delta, note, onHand }`.
- **`setBackorderLimit(productId, backorderLimit, context?)`**: Sets the backorder allowance (`0` closes it, `null` removes the cap). It writes no ledger row. It reads the previous value, writes the new one, and builds the audit metadata with `auditChanges`. It then clears the availability cache and returns the fresh level. Audited as `ADMIN_BACKORDER_LIMIT_SET`. `context` is optional here, unlike the other two.
- **`applyAdminStockTransition`** (internal): The shared body of `receive` and `adjust`. It checks the product exists, applies the transition, maps failure to a status, reads back the level, records the audit, and returns 200. The `AdminStockTransition` interface describes what each caller supplies (`onFailure`, `allocates`, `auditAction`, `buildAuditMetadata`).
- **`receiveAndAllocate`** (internal): Runs `applyTransition` and `allocateWithin` in a single `withTransaction`. After the commit it calls `nudgeOutbox()` and `forgetAvailability([productId])`.
- **`levelFor`** (internal): Reads the level via `stockLevelRepository.findByProductId` and presents it with `presentInventoryLevel`. It returns `null` if there is no level row.

## Relationships
- **`../repository`**: `stockLevelRepository` supplies `findByProductId` and `setBackorderLimit`.
- **`./transition`**: `applyTransition` performs the guarded stock movement. A `false` result means it refused.
- **`./allocate`**: `allocateWithin` serves waiting paid preorders inside the same transaction session.
- **`./availability`**: `forgetAvailability` invalidates the cached availability after a write.
- **`@modules/products`**: `productService` is used to check that the product exists and to get its title before and after writes.
- **`../presenter`**: `presentInventoryLevel` shapes the level that is returned.
- **`../audit`**: `inventoryAuditActions` provides the audit action names.
- **`@infrastructure/observability/audit`** and **`audit-changes`**: `recordAudit` emits audit records. `auditChanges` builds the before/after metadata for the backorder limit.
- **`@infrastructure/runtime/database`**: `withTransaction` wraps the receive-and-allocate write.
- **`@kernel/outbox`**: `nudgeOutbox` wakes the outbox relay after commit.
- **`@infrastructure/http/response`**: `generateSuccess` and `generateReject` build the responses.
- **`@infrastructure/i18n`**: `t` provides the localized error messages.
- **`./index`**: not imported by this file. It is listed as a graph neighbor, and its relationship to this file is not visible here.

## Notes
- The existence check runs **before** the write. `receive`'s condition matches any row or creates one, so without the check an unknown product would still get a level row and a ledger entry.
- `adjust` cannot tell from `applyTransition`'s `false` which rule refused (product missing or below reserved). Its `onFailure` re-reads the product to choose between 404 and 409. This avoids a misleading stock conflict when the product was deleted between the check and the write.
- Anything that cannot roll back (outbox nudge, availability cache invalidation) runs only after the transaction commits.
- Writes that do not raise `available` (`adjust` with `delta <= 0`) skip the transaction and allocation path and call `applyTransition` directly.
- `setBackorderLimit` may be called without `context`. Its doc comment says tests omit it to skip the audit emit.
- Lowering the backorder limit below the outstanding amount is allowed. Existing orders stand and only new ones are refused.
