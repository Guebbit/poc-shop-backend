---
source: src/modules/stock-alerts/module.ts
source_sha256: e55e01c78b19bb8720088f829faef340a6b1d280d6ca92ced1ed938c4e948845
context_sha256: af680bc2682d0677ffb2a84f99e70822b32cb2fa1f75897a54ca59e33fd57062
generated_at: 2026-12-14T14:19:47.184036+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/module.ts

## Purpose
Manifest entry for the `stock-alerts` module. Buyers sign in and ask to be notified once when an out-of-stock product can be ordered again. The module owns the requests and the single email. Per the header comment, `notifications` writes the inbox row from this module's event. No event announces a restock. A five-minute sweep asks `inventory` which waiting products are no longer `out_of_stock`. This file wires the module's routes, config, jobs, personal-data handling, event subscription, locales and templates into the kernel registry.

## Key elements
- **Default export** (`satisfies AppModule`): the module definition.
  - `name: 'stock-alerts'`.
  - `mounts`: the `router` from `./routes`, mounted at `/stock-alerts`.
  - `config`: `[stockAlertsConfig.slice]`, from `./config`.
  - `jobs`: `stockAlertsJobs`, from `./jobs`.
  - `personalData`: one section, `stockAlerts`.
    - `collect` calls `stockAlertService.exportRows(userId)`.
    - `erase` calls `stockAlertService.removeByUserId(userId, session)`. It joins the caller's own hard-delete transaction.
  - `subscribe`: registers a handler with `onDomainEvent` for `PRODUCT_DELETED`.
  - `locales` and `templates`: the `locales` and `templates` directories beside the file.

## Relationships
- `src/kernel/registry.ts`: supplies the `AppModule` type that the export must satisfy.
- `src/kernel/events.ts`: supplies `onDomainEvent`, used to subscribe to `PRODUCT_DELETED`.
- `src/modules/products/index.ts`: the module imports `PRODUCT_DELETED` and `productService` from `@modules/products`. The event handler uses both.
- `src/modules/stock-alerts/routes.ts`, `jobs.ts`, `service.ts`, `config.ts`: provide the router, background jobs, `stockAlertService` and config slice that this manifest wires together.
- `src/modules/inventory/module.ts`: not imported here. The header says the sweep job queries `inventory`, and that job lives in `./jobs`.
- `notifications`: not imported here. The header says it writes the inbox row from this module's event.

## Notes
- The `PRODUCT_DELETED` handler removes alerts for the product only if the product is not live again. A retried delivery can arrive after a restore, and a request for a product that is on sale again should still stand.
- The `erase` hook takes the caller's `session` so the erase runs in the account hard-delete transaction.
