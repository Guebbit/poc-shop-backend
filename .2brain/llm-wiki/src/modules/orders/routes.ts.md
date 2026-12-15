---
source: src/modules/orders/routes.ts
source_sha256: 85bb7c3401e9444fab4c8acabd067834a901f2eecd950bd430323369c6cd7748
context_sha256: 050ff40ad3700e846b01f7fb74f0c802f3755bcd8aeaeabfbacd0e46f7b00d27
generated_at: 2026-12-14T13:24:02.046676+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/routes.ts

## Purpose
Express router for order management. Every route requires a session, and a caller holding only `read:Order` sees only their own orders. It also fixes route registration order, so static segments (`/search`, `/export`) and longer paths (`/:id/hard`, `/:id/cancel`) aren't swallowed by `/:id`.

## Key elements
- `router`: the exported Express `Router`.
- `router.use(getAuth, isAuth)`: session-only authentication for the whole router. It deliberately uses `isAuth`, not `isAuthOrCredential`, so an API key can't reach `authContext`-scoped routes and widen "my orders" to a wider scope.
- `isOperatorCancel(request)`: private predicate. It is true when the caller holds `update:Order` (checked via `holds(callerForSubject(authContext, 'Order'), ...)`). It is used with `requireFreshAuthWhen(..., 'critical')`, so only operator cancels need a fresh session.
- Routes, in registration order:
  - `POST /search` → `getOrders` (`noStore`)
  - `GET /` → `getOrders` (`privateNoCache`)
  - `GET /export` → `requirePermission('export','Order')`, `ordersExportLimiter`, `getOrdersExport`
  - `POST /` → `create:Order`, `idempotencyKey`, `createOrder`
  - `POST /:id/cancel` → `postCancelOrder` (the only write a customer can make)
  - `POST /:id/override-status` → `override:Order`, `postOrderOverrideStatus`
  - `PUT /:id/shipping-address` and `PUT /:id/billing-address` → `update:Order`, `putShippingAddress` / `putBillingAddress`
  - `GET /:id/timeline` → `privateNoCache`, `getOrderTimeline`
  - `POST /:id/timeline/notes` → `update:Order`, `ordersNoteLimiter`, `idempotencyKey`, `postOrderNote`
  - `DELETE /:id/timeline/notes/:eventId` → `update:Order`, `deleteOrderNote`
  - `GET /:id` → `privateNoCache`, `getOrderItem`
  - `PUT /:id` → `update:Order`, `replaceOrderById`
  - `PATCH /:id` → `update:Order`, `updateOrderById`
  - `DELETE /:id` → `delete:Order`, `deleteOrders` (soft delete unless `?hardDelete=true`)
  - `POST /:id/restore` → `delete:Order`, `restoreOrders`
  - `DELETE /:id/hard` → `delete:Order`, `routeFlag('hardDelete')`, `deleteOrders`

## Relationships
- **Controllers** (`controllers/*`): each route delegates to one handler. `getOrders` serves both `POST /search` and `GET /`, and `deleteOrders` serves both `DELETE /:id` and `DELETE /:id/hard`. The controllers `post-order`, `update-order`, `put-shipping-address` and `put-billing-address` are imported but are not in the neighbor list.
- **`@kernel/middlewares/authorizations`**: supplies `getAuth`, `isAuth`, `requirePermission` and `requireFreshAuthWhen`.
- **`@kernel/ability`** (`holds`) and **`@kernel/permissions`** (`callerForSubject`): used only in `isOperatorCancel`.
- **`@infrastructure/http/middlewares/cache`**: `noStore` and `privateNoCache` set the response cache headers.
- **`@infrastructure/http/middlewares/idempotency`**: `idempotencyKey` is applied to order creation and note creation.
- **`@infrastructure/http/middlewares/route-flag`**: `routeFlag('hardDelete')` sets the flag for `DELETE /:id/hard`.
- **`./rate-limits`**: `ordersExportLimiter` and `ordersNoteLimiter` are per-account budgets.
- **`invoicing` module**: mounts its own router at the same `/orders` basePath and owns `GET /orders/{id}/invoice` and `/credit-note`. The mount order doesn't matter, because `/:id` matches only one path segment.

## Notes
- Order of middlewares matters:
  - Export: the permission check (which carries its own step-up) runs before the rate limiter and the controller.
  - Notes: the permission check runs first, then the rate limit, then the idempotency ledger, so a replayed note still counts against the budget.
  - Creation: `idempotencyKey` is set up so a retry replays the same order.
  - Cancel: the fresh-auth guard runs before the controller and before any cache is touched.
- Order reads are never Redis-cached, because the answers depend on the caller. `POST` answers use `noStore`, and `GET` answers use `privateNoCache`. The export controller sets its own `private, no-store` header on the CSV.
- The staff address-update routes are registered before `/:id`. The billing one notes that `invoicing` cancels and reissues an invoice already issued.
- The purchase holds live in a separate router (`purchase-hold-routes.ts`), and that router admits an API key.
