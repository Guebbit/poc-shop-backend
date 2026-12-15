---
source: src/modules/inventory/module.ts
source_sha256: ef023c77c0aadbc20476fc1404c9aabcbf0e0e1b9b7d8a0548a0638d7003cc28
context_sha256: 7f0390b967f3feee05e1301d43903e1d92610c14e9d0e1740806774a955fd208
generated_at: 2026-12-14T12:39:14.619472+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/module.ts

## Purpose
Manifest for the `inventory` module. It mounts the module's routes, registers its jobs, figures and config slice, and subscribes to domain events from `products` and from inventory itself. Inventory owns stock counters, the reservation lifecycle and the ledger. Counters live in the module's own `stocklevels` collection. The module doc says each transition is exactly-once through a conditionally claimed status.

## Key elements
- **Default export (`satisfies AppModule`)** is the manifest. Its fields are:
  - `name: 'inventory'`.
  - `mounts`:
    - `/inventory` serves `router`.
    - `/products` serves `availabilityRouter`.
  - `jobs`: `inventoryJobs`.
  - `figures`:
    - `lowStock` comes from `inventoryService.lowStockCount`.
    - `unitsReserved` comes from `stockLevelRepository.sumReserved`.
    - They appear as totals on the observability overview, and the comments say they match the two gauges.
  - `config`: `[inventoryConfig.slice]`.
  - `locales`: the `locales` directory next to the file.
  - `personalData: 'none'`. Movements and holds are keyed by product and order, not by person.
- **`subscribe()`** wires these domain-event handlers:
  - `PRODUCT_CREATED` calls `openLevel(productId)`.
  - `PRODUCT_DELETED` calls `removeLevel` only when `hardDelete` is true. It then calls `forgetAvailability([productId])` in either case.
  - `PRODUCT_TERMS_CHANGED` calls `forgetAvailability([productId])`.
  - `PREORDER_ALLOCATED` calls `forgetAvailability([productId])`.
  - `STOCK_RETAKEN` calls `forgetAvailability(productIds)`.
- The side-effect import of `./metrics` registers the two domain gauges at module load.

## Relationships
- **`@kernel/registry`** supplies the `AppModule` type that the manifest must satisfy.
- **`@kernel/events`** supplies `onDomainEvent`, which `subscribe` uses.
- **`@modules/products`** supplies `PRODUCT_CREATED`, `PRODUCT_DELETED` and `PRODUCT_TERMS_CHANGED`. Inventory depends on `products`, which cannot import inventory back. It emits events instead of calling in.
- **`./routes`** and **`./availability-routes`** provide the two routers that are mounted.
- **`./services/levels`** provides `openLevel` and `removeLevel`.
- **`./services/availability`** provides `forgetAvailability`, which drops cached availability entries.
- **`./services`** provides `inventoryService`.
- **`./repository`** provides `stockLevelRepository`.
- **`./events`** provides `PREORDER_ALLOCATED` and `STOCK_RETAKEN`, which are inventory's own events.
- **`./config`** provides the config slice.
- **`./jobs`** provides the job definitions.
- **`./metrics`** is imported for its gauge registration.
- **`openapi.yaml`** and the two integration tests (`figures.test.ts`, `opening-stock.test.ts`) are related files. The manifest doesn't import them.

## Notes
- **Mount order matters.** `/inventory` must stay first because `security.ts` reads the first mount's base path for `rawBodyPaths`. The `/products` mount's position ahead of `products` is explained in `./availability-routes.ts`.
- **Zero-stock rows.** `openLevel` creates the row at zero so zero-stock products still show on the stock board and the low-stock gauge. It books no unit, because stock enters only through `receive`. It passes no audit context, since admins already see `ADMIN_PRODUCT_CREATED`. Outbox redelivery finds the existing row.
- **Soft delete and restore.** A soft delete or restore leaves the counters untouched. Only a hard delete removes the level row.
- **Cache invalidation after commit.** `PREORDER_ALLOCATED` and `STOCK_RETAKEN` exist because those counter moves happen inside the payer's transaction. A cache delete there would not roll back. The cache's owner deletes the entry after commit. This is eventually consistent, and the entry's own 60-second lifetime bounds the staleness.
- **No seeding scenario.** The manifest has no entry in `scenarios/index.ts`. A hold exists only after checkout, so seeding one would be an unreachable state. Reservations are also never serialized to a client.
- The module header points to `docs/modules/inventory.md` for the neighbourhood and the reason `products` holds no stock.
