---
source: src/modules/orders/services/scope.ts
source_sha256: d808df9eb1f4498af89e3ed20f3a3d5fe50789cfd16df8d91becb2a517041257
context_sha256: 0997006a6509d26e3de165d549f6b47d8de02832d73b2c68d92b23ce90a6badf
generated_at: 2026-12-15T06:22:43.589276+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/scope.ts

## Purpose
Answers two questions the rest of the orders services ask before writing: which orders a caller may read or cancel (the `*Scope` helpers), and which lifecycle column applies to the caller (`actorOf`). Scopes are query-filter fragments built from the caller's rules, not hand-assembled. What a caller may do to a single order lives in `./actions`.

## Key elements
- `callerScope(context?)`: the read scope for orders. It delegates to `accessibleFilter(context, 'Order')`. It returns `{}` for roles that read everything, never `undefined`.
- `cancelScope(authContext, ownOnly = false)`: the write scope for cancelling.
  - An operator (`update:Order`) gets the `update` scope from `accessibleFilter`.
  - A customer, or any call with `ownOnly = true` (a withdrawal), gets `ownLiveScope(authContext.id)`.
  - A customer with no auth context gets `accessibleFilter(undefined, 'Order', 'update')`.
- `ownerScope(userId)`: one account's orders by id, including soft-deleted rows. It delegates to the orders repository. The doc comment names the `account` data export as the intended caller.
- `ownLiveScope(userId)`: `ownerScope` plus `deletedAt: null`. It is the single spelling of "this buyer's own live orders", so other modules don't need to know about `deletedAt`.
- `actorOf(authContext?)`: returns an `OrderActor` of `'system'`, `'admin'` or `'customer'`.
  - `'system'` when `isSystemActor` is true.
  - `'admin'` when the caller holds `update:Order`.
  - `'customer'` otherwise.

## Relationships
- `src/kernel/access/query.ts`: `accessibleFilter` compiles the rule-based filters behind `callerScope` and `cancelScope`.
- `src/kernel/permissions.ts`: `isSystemActor` and `callerForSubject` are used by `actorOf`.
- `src/kernel/ability.ts`: `holds` performs the `update:Order` check in `actorOf`.
- `src/modules/orders/repository.ts`: the orders repository backs `ownerScope`.
- `src/modules/orders/domain/index.ts`: supplies the `OrderActor` type.
- `src/modules/orders/domain/lifecycle.ts`: referenced in a comment as the reason `actorOf` checks for the system actor first.
- `src/types/auth-context.ts` / `src/types/index.ts`: supply `AuthContext` (imported via `@types`).
- `src/modules/orders/services/actions.ts`: handles per-order permissions. This file only covers read and cancel scoping and actor selection.
- Other service files (`cancel.ts`, `read.ts`, `index.ts`) are graph neighbors. This file's content doesn't show how they use it, though the header says other files here call `callerScope` and `actorOf` before writing.

## Notes
- **Check order in `actorOf`:** `SYSTEM_ACTOR` carries `roles.tenant: 'admin'` for ordinary permission checks. The system-actor check must run first, or the reservation-sweep expiry would be treated as an admin and get the wider `canceled` rule.
- **Read and write scopes are separate:** operators and support agents can read every order (`display:Order`) without being able to cancel any. `cancelScope` therefore uses the `update` key rather than reusing `callerScope`.
- **Operator gate:** `actorOf` checks `update:Order` by name, the same key `cancelOnRequestById` uses. A broader check would reduce moderators and managers to the customer column.
- **Withdrawals:** `ownOnly = true` restricts even an operator to their own live orders, because only the buyer may withdraw.
- **No caller id:** a customer without an id gets the update-scope filter for an undefined caller, per the code, rather than an own-orders filter.
