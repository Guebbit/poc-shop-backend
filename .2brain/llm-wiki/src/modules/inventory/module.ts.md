---
source: src/modules/inventory/module.ts
source_sha256: ef023c77c0aadbc20476fc1404c9aabcbf0e0e1b9b7d8a0548a0638d7003cc28
context_sha256: 28e58981a06442695acc514fc4e5138b827c59bde613f1ccd9fe43c32a2e85e7
generated_at: 2026-12-19T11:30:46.959604+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/module.ts

## Purpose
Manifest entry for the `inventory` module. The module owns stock counters (in its own `stocklevels` collection), the reservation lifecycle, and the ledger behind them. This file declares the module to the kernel registry. It mounts routes, jobs, config, locales and observability figures, and it subscribes to domain events from `products` and from itself.

## Key elements
- **Default export (`satisfies AppModule`)**: the manifest.
  - `name: 'inventory'`.
  - `mounts`:
    - `/inventory` → `router`. It is deliberately first, because `security.ts` reads the first mount's base path for `rawBodyPaths`.
    - `/products` → `availabilityRouter`. These are the availability reads, served under the catalogue URL.
  - `jobs`: `inventoryJobs`.
  - `figures`: `lowStock` (`inventoryService.lowStockCount`) and `unitsReserved` (`stockLevelRepository.sumReserved`). Both are totals shown on the observability overview, and they match the two domain gauges.
  - `config`: `[inventoryConfig.slice]`.
  - `locales`: the `locales` directory next to the file.
  - `personalData: 'none'`. Movements and holds are keyed by product and order, never by person.
- **`subscribe()`**: registers the event handlers via `onDomainEvent`:
  - `PRODUCT_CREATED` → `openLevel(productId)`. This creates a zero-stock level row. It books no unit, because stock enters only through `receive`.
  - `PRODUCT_DELETED` → `removeLevel` only when `hardDelete` is true. In every case it then calls `forgetAvailability([productId])`. A soft delete leaves the counters intact so a restore can bring them back.
  - `PRODUCT_TERMS_CHANGED` → `forgetAvailability([productId])`. This covers edits to sale flags, the backorder switch and dates, and restores.
  - `PREORDER_ALLOCATED` → `forgetAvailability([productId])`.
  - `STOCK_RETAKEN` → `forgetAvailability(productIds)`.

## Relationships
- `src/kernel/registry.ts`: supplies the `AppModule` type that the manifest must satisfy.
- `src/kernel/events.ts`: supplies `onDomainEvent`, used for all subscriptions.
- `products` (the `@modules/products` import, not in the neighbor list): source of `PRODUCT_CREATED`, `PRODUCT_DELETED` and `PRODUCT_TERMS_CHANGED`. It cannot import inventory, so it emits events instead.
- `./routes` and `./availability-routes`: provide the two mounted routers.
- `./services/levels` provides `openLevel` and `removeLevel`. `./services/availability` provides `forgetAvailability`. `./services` provides `inventoryService`, whose `lowStockCount` backs a figure.
- `./repository`: provides `stockLevelRepository`, whose `sumReserved` backs a figure.
- `./config`, `./jobs`: supply the config slice and the job list.
- `./events`: defines `PREORDER_ALLOCATED` and `STOCK_RETAKEN`, which this module both emits and consumes.
- `./metrics`: a side-effect import that registers the two domain gauges at load.
- `locales/` and `module.yaml` sit alongside the file. The file only references `locales` directly.
- `src/modules/cart/module.ts` and `src/modules/delivery/module.ts` are graph neighbors. This file contains no direct reference to either.

## Notes
- The dependency graph must stay acyclic (see `.dependency-cruiser.cjs`). Inventory depends on `products`, never the reverse, so new-product stock arrives by event.
- The availability cache is invalidated only after commit, through events. `PREORDER_ALLOCATED` and `STOCK_RETAKEN` fire for counter moves inside a payer's transaction, where a cache delete would not roll back. Invalidation is eventually consistent, and the entry's own 60-second lifetime bounds the staleness.
- Redelivery from the outbox is expected. `openLevel` is safe to re-run because the redelivery finds the existing row.
- There is intentionally no entry in `scenarios/index.ts`. A hold exists only after checkout, and reservations are never serialized to clients.
- No audit context is attached to level creation. The admin sees `ADMIN_PRODUCT_CREATED` for this row.
- See `docs/modules/inventory.md` for the neighbourhood and the availability reads.
