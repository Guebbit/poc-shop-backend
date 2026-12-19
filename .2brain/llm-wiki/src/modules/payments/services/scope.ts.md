---
source: src/modules/payments/services/scope.ts
generated_at: 2026-12-19T11:58:29.768243+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/scope.ts

## Purpose
Defines the row-scoping rules for the payments collection. Other payment services read through these functions to decide which payments, and which orders, a caller may touch. Read scope and action scope are kept separate on purpose.

## Key elements
- **`callerScope(context?)`**: the READ scope. It returns `accessibleFilter(context, 'Payment')`. Payments are never soft-deleted, so ownership is the only axis. It mirrors `orderService.callerScope`.
- **`payerScope(context?)`**: the scope for CONFIRM and SYNC. It returns `paymentRepository.ownerScope(context.id)`, so only the caller's own payments match. With no context it falls back to `callerScope(undefined)`, the anonymous read scope, which matches nothing.
- **`buyerOrderScope(context?)`**: the orders a caller may open a payment intent on, meaning their own live orders. It uses `orderService.ownLiveScope(context.id)`. With no context it falls back to `orderService.callerScope(undefined)`.
- **`readsAllPayments(context?)`**: returns a boolean. It is true only when the caller holds the `display:Payment` rule, checked via `heldRules(callerForSubject(context, 'Payment'))`. Callers with this rule may be sent the provider's own ids and a refund's failure reason.

## Relationships
- Uses `src/kernel/access/query.ts` (`accessibleFilter`), `src/kernel/permissions.ts` (`callerForSubject`) and `src/kernel/ability.ts` (`heldRules`) for the permission logic.
- Uses `orderService` from `src/modules/orders/index.ts` for order scopes.
- Uses `src/modules/payments/repository.ts` for payer scoping (`paymentRepository.ownerScope`).
- Takes `AuthContext` (from `src/types/auth-context.ts`) as its input type.
- The sibling services in the neighbor list (`intent`, `list`, `refunds`, `external-refunds`, `reconcile`, `settlement`, `view`) are described in the file's module doc as reading through this rule. The file itself doesn't show how each one uses it.

## Notes
- Action steps (confirm, sync, open an intent) deliberately use `payerScope` or `buyerOrderScope` rather than `callerScope`. A role holding `display:Payment` or `display:Order` could otherwise reach other people's records through the read scope.
- `readsAllPayments` checks the rule by key name. A plain `holds` check would also return true for `read:Payment`.
- All functions accept an optional `AuthContext`. With none, the scope functions fall back to the anonymous read scope, which matches nothing, and `readsAllPayments` returns `false`.
