---
source: src/modules/orders/openapi.root.yaml
source_sha256: ed11ab8a305bfb4d30d8c457663bb2a76304bcb4b7d85dae575fdf1995dd8502
context_sha256: b9253308da18853988e422c7b73b3eb83112dd43279fe989d7649afcbde58ba2
generated_at: 2026-12-19T11:43:14.177529+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/openapi.root.yaml

## Purpose
An OpenAPI fragment that declares what the `orders` module adds to the root API contract. It adds the purchase hold currently in force to `AccountView`, which is returned by `GET /account` and by the three sign-in answers. It is not a standalone document. A bundler merges it into the root contract, and it is removed along with the module.

## Key elements
- `x-extends`: maps `AccountView` to `[AccountViewPurchaseHold]`, so the root schema is extended with that schema's properties.
- `components.schemas.AccountViewPurchaseHold`: a schema that holds one property, `purchaseHold`.
- `purchaseHold`: a `$ref` to `PurchaseHold` in `./openapi.yaml#/components/schemas/PurchaseHold`.

## Relationships
- `src/modules/orders/openapi.yaml`: this file is the module's own contract, and it defines the `PurchaseHold` schema. This fragment only references it and does not redefine it.

## Notes
- `purchaseHold` appears only while a hold is in force. An expired or lifted hold is omitted.
- The buyer reads their own hold, which drives the cart banner. Who placed the hold is never sent over the wire.
- The `$ref` is relative to this file, so it must stay beside `openapi.yaml`.
- The header comment says the bundler merges this fragment via `x-properties-from`.
