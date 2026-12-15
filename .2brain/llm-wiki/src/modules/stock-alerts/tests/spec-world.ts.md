---
source: src/modules/stock-alerts/tests/spec-world.ts
source_sha256: 883e69a62acafd32a283e16d5944eb689dcf76493a7bcaebb17ceef2e130bc85
context_sha256: 48e1f2a41f47643694f9e2a08a2960407cd6a0c9b2018ccb7ba8fa729468d232
generated_at: 2026-12-14T14:20:52.972361+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/tests/spec-world.ts

## Purpose
Declares what the `stock-alerts` module contributes to the shared "spec world" used by the sweeps. It seeds a request, made by the account the sweep runs as, to be notified when an out-of-stock product is back in stock. The file's doc comment points to `docs/understand/modules-template.md#what-to-clean-up-by-hand`.

## Key elements
- `specWorld` (the only export), typed as `SpecWorldContribution`, with these fields:
  - `key: 'stockAlertProductId'` is the name under which the seeded value is exposed. The value is the product's id as a string.
  - `seed(owner)` creates a product with `onHand: 0` through `createProduct`. It then calls `stockAlertService.ask(String(owner._id), String(product._id))`. If the result is not `success`, it throws `Error('spec-world: the stock alert was refused')`. Otherwise it returns the product id as a string.
  - `pathPrefixes: [/^\/stock-alerts\//]` is a regex list that matches paths under `/stock-alerts/`.
  - `personalData: 'stockAlerts'` is a string label. Its consumer is not visible in this file.

## Relationships
- `tests/support/spec-world.ts` defines the `SpecWorldContribution` type that this file implements.
- `src/modules/products/tests/factories.ts` provides `createProduct`, used to make the out-of-stock product.
- `src/modules/stock-alerts/service.ts` provides `stockAlertService`, whose `ask` method registers the alert for the owner and product.

## Notes
- The product has no stock on purpose. The comment says a request for an available product is refused, so seeding fails if the product is in stock.
- The product is created for this seed alone, so the alert does not depend on other fixtures.
- `owner` is used only through `owner._id`.
