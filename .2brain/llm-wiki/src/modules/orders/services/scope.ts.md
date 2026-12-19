---
source: src/modules/orders/services/scope.ts
source_sha256: d808df9eb1f4498af89e3ed20f3a3d5fe50789cfd16df8d91becb2a517041257
context_sha256: e4a6ea9d34969728151ca8798083363762d62aa4f7f0d17d9e84443adc2834fe
generated_at: 2026-12-19T11:46:12.667146+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/scope.ts

## Purpose
Defines who may read or cancel which orders, and which lifecycle "actor" column a caller falls under. Other order services call these helpers before they read or write. Per-order permissions live in `./actions`.

## Key elements
- `callerScope(context?)`: read-scope filter for the caller. It delegates to `accessibleFilter(context, 'Order')`, so the filter is compiled from the caller's rules. It returns `{}` for roles with no restriction, never `undefined`.
- `cancelScope(authContext, ownOnly = false)`: filter for the orders a caller may cancel. It uses the write scope (`update:Order`), not the read scope.
  - Operators get every live order the `update` key reaches.
  - Customers, and any withdrawal (`ownOnly`), get only their own live orders, via `ownLiveScope`.
  - A customer with no auth context falls back to `accessibleFilter(undefined, 'Order', 'update')`.
- `ownerScope(userId)`: one account's orders, including soft-deleted ones. It delegates to the order repository's `ownerScope`. Its documented use is the account data export.
- `ownLiveScope(userId)`: `ownerScope` plus `deletedAt: null`. It is the single definition of "this buyer's live orders".
- `actorOf(authContext?)`: returns an `OrderActor` of `'system'`, `'admin'` or `'customer'`.
  - `'system'` is for `SYSTEM_ACTOR`, checked first via `isSystemActor`.
  - `'admin'` is for callers who hold `update:Order`.
  - `'customer'` is for everyone else.

## Relationships
- `src/kernel/access/query.ts`: `accessibleFilter` builds the read and cancel scopes.
- `src/kernel/permissions.ts`: supplies `isSystemActor` and `callerForSubject`.
- `src/kernel/ability.ts`: supplies `holds`, used for the `update:Order` check.
- `src/modules/orders/repository.ts`: the repository's `ownerScope` is the base owner filter.
- `src/modules/orders/domain/index.ts`: provides the `OrderActor` type.
- `src/types/auth-context.ts` and `src/types/index.ts`: provide `AuthContext` (imported from `@types`).
- `src/modules/orders/domain/lifecycle.ts`: the file's comments point to it for the lifecycle rule on canceling a pending order, which `actorOf`'s ordering protects.
- `src/modules/orders/services/actions.ts`: the module comment says per-order permissions live there.
- The file's comments name `cancelOnRequestById` as the other user of the `update:Order` operator/customer split, and `account`'s data export as the caller of `ownerScope`.
- The file's own comment calls it the shared pre-write check for sibling files in `services/`. This page does not confirm which of them import it.

## Notes
- `actorOf` must check `isSystemActor` before any role check. `SYSTEM_ACTOR` carries `roles.tenant: 'admin'`, so a plain role check would give the reservation-sweep expiry the admin column's wider `canceled` rule.
- The operator check uses the `update:Order` permission by name, not a broader role check. A broader check would have dropped moderators and managers into the customer column.
- Read and write scopes are deliberately separate. Warehouse operators and support agents can read every order (`display:Order`) without being allowed to cancel any.
- `ownLiveScope` keeps callers from needing to know that orders mark deletion with `deletedAt`.
