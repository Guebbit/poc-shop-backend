---
source: src/modules/orders/openapi.root.yaml
source_sha256: ed11ab8a305bfb4d30d8c457663bb2a76304bcb4b7d85dae575fdf1995dd8502
context_sha256: 8c676684118d91e11af0ea371a4ff312a4bb61cc1ec12895db02aad56edb57ca
generated_at: 2026-12-14T13:22:36.635157+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/openapi.root.yaml

## Purpose
An OpenAPI fragment (not a standalone document) that declares what the `orders` module adds to the root API contract: the purchase hold currently in force, exposed on `GET /account` and on the three sign-in answers, which all share the `AccountView` schema. The bundler merges it into the root contract, and it is removed along with the module.

## Key elements
- `x-extends: AccountView: [AccountViewPurchaseHold]` extends the root `AccountView` schema with the `AccountViewPurchaseHold` schema.
- `components.schemas.AccountViewPurchaseHold` adds a single `purchaseHold` property, a `$ref` to `PurchaseHold` in `./openapi.yaml#/components/schemas/PurchaseHold`.

## Relationships
- `src/modules/orders/openapi.yaml`: this file's only reference target. It supplies the `PurchaseHold` schema that `purchaseHold` points to.
- `src/modules/shop-tasks/openapi.notifications.yaml`: no interaction is visible in this file's content.

## Notes
- `purchaseHold` appears only while a hold is in force. Expired or lifted holds are omitted.
- The buyer reads their own hold, which drives the cart banner. Who placed the hold is never sent over the wire.
- The header comment says the bundler merges the fragment via `x-properties-from`, but the file itself uses `x-extends`. The file doesn't show how the two relate.
