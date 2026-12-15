---
source: src/modules/orders/purchase-hold-routes.ts
source_sha256: 4cc8f2a950ae9778212f705ab170ecc0f493755708e671f05cc233e198f07a4a
context_sha256: e06f622908d31a8126546ded80bd6ce21b6c68d39c372a8f1d5e710b42f94b22
generated_at: 2026-12-14T13:23:27.379050+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/purchase-hold-routes.ts

## Purpose
Defines the Express router for the `/purchase-holds` resource. It exposes a staff-only list of held accounts and two actions: pausing a buyer's checkout and ending the pause. It is a separate router because it is its own resource, mounted at its own path beside `./routes`. The docs reference is `docs/modules/orders.md#the-purchase-hold`.

## Key elements
- `router`: the exported Express `Router`.
- `router.use(getAuth, isAuthOrCredential)`: applies auth to every route. It uses `isAuthOrCredential` rather than `isAuth`, so an `sk_...` API key can reach this module.
- `GET /`: requires `read` on `PurchaseHold`, then `privateNoCache` (the rows are staff-only), then `getPurchaseHolds`. It lists the accounts the shop paused or flagged.
- `POST /:userId/place`: requires `update` on `PurchaseHold`, then runs `postPlacePurchaseHold`. It pauses checkout for one account.
- `POST /:userId/lift`: requires `update` on `PurchaseHold`, then runs `postLiftPurchaseHold`. It ends the pause.

## Relationships
- `src/kernel/middlewares/authorizations.ts`: supplies `getAuth`, `isAuthOrCredential` and `requirePermission`, which handle authentication and permission checks.
- `src/infrastructure/http/middlewares/cache.ts`: supplies `privateNoCache`, used only on the GET list.
- `src/modules/orders/controllers/get-purchase-holds.ts`, `post-place-purchase-hold.ts` and `post-lift-purchase-hold.ts`: the handlers bound to the three routes.
- `src/modules/orders/module.ts`: a graph neighbor, but this file doesn't import it. The header says the router is mounted at its own path beside `./routes`.

## Notes
- No controller reads `authContext`, so API-key access carries no per-caller logic in the handlers.
- Placing or lifting a hold is a staff act on a buyer's standing and doesn't touch their login.
- A repeat place or lift finds the state already reached and answers 409.
- The POST routes don't use `privateNoCache`.
