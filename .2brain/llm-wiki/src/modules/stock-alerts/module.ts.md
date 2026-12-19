---
source: src/modules/stock-alerts/module.ts
source_sha256: e55e01c78b19bb8720088f829faef340a6b1d280d6ca92ced1ed938c4e948845
context_sha256: 2f6f5f66f748f95289dd2359720d4f15b97faf5968f74e7494717cab1b20c992
generated_at: 2026-12-19T12:13:25.522735+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/module.ts

## Purpose
Manifest entry for the `stock-alerts` module. Stock alerts let a signed-in buyer ask to be told once when a product they cannot order can be ordered again. The module owns the requests and the single mail. `notifications` writes the inbox row from this module's event. Nothing announces a restock. A five-minute sweep asks `inventory` which waiting products are no longer `out_of_stock`. This file wires the module's routes, config, jobs, personal-data handling, event subscription, locales and templates into the kernel registry.

## Key elements
- **Default export** is an object that `satisfies AppModule`, with these fields:
  - `name: 'stock-alerts'`.
  - `mounts`: mounts `router` from `./routes` at `/stock-alerts`.
  - `config`: `[stockAlertsConfig.slice]`.
  - `jobs`: `stockAlertsJobs`.
  - `personalData`: one section, `stockAlerts`.
    - `collect` exports the subject's rows via `stockAlertService.exportRows(userId)`.
    - `erase` calls `stockAlertService.removeByUserId(userId, session)`, so it joins the caller's own hard-delete transaction.
  - `subscribe`: registers an `onDomainEvent` handler for `PRODUCT_DELETED`.
  - `locales` and `templates`: the `locales` and `templates` directories next to this file, resolved with `__dirname`.

## Relationships
- `src/kernel/registry.ts`: supplies the `AppModule` type that the manifest must satisfy.
- `src/kernel/events.ts`: supplies `onDomainEvent`, used for the subscription.
- `src/modules/products/index.ts`: supplies `PRODUCT_DELETED` and `productService`, which the delete handler uses to check whether the product is live.
- `src/modules/stock-alerts/routes.ts`: supplies `router`.
- `src/modules/stock-alerts/jobs.ts`: supplies `stockAlertsJobs`.
- `src/modules/stock-alerts/service.ts`: supplies `stockAlertService`, which handles export, erase and removal of alerts.
- `src/modules/stock-alerts/config.ts`: supplies `stockAlertsConfig`.
- `src/modules/stock-alerts/module.yaml`, `src/modules/shop-tasks/module.ts` and `tests/integration/erasure-shop.test.ts` are graph neighbors. This file does not import them, so it shows no direct interaction with them. The `personalData` hook is what account erasure uses to cover this module's rows.

## Notes
- On `PRODUCT_DELETED`, the handler removes the alerts for that product only if `productService.isLive(productId)` is false. A retried delivery can arrive after a restore, and a request for a product that is on sale again should stand.
- The file's docs say account erase covers the rows through `personalData`.
- The file's `@see` points to `docs/modules/stock-alerts.md#its-neighbourhood`.
