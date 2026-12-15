---
source: src/modules/payments/services/scope.ts
source_sha256: 4696f2a6b339313b64ac86ff58dbb4f0654cf39880b278a82e05271f75ade43f
context_sha256: 09352b3a6d878d8aa8457093df69bef2de35d88b66eb8b02708eba8d9f6e9a03
generated_at: 2026-12-15T06:27:25.450258+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/services/scope.ts

## Purpose
Defines row scoping for the payments collection: which payments, and which orders, a caller may read or act on. Other files in the payments services read through these rules instead of building their own filters. It separates the broad READ scope from the narrower scopes for the customer's own money steps.

## Key elements
- `callerScope(context?)` – READ scope for payments. It returns `accessibleFilter(context, 'Payment')`. The module's comments say this is the same rule `orderService.callerScope` applies to orders. Payments are never soft-deleted, so ownership is the only axis.
- `payerScope(context?)` – scope for confirming or syncing a payment: the caller's own payments only. With a context it returns the payment repository's `ownerScope(context.id)`. Without one it returns `callerScope(undefined)`, the anonymous read scope, which matches nothing.
- `buyerOrderScope(context?)` – scope for the orders a caller may open a payment intent on: their own live orders. With a context it returns the order service's `ownLiveScope(context.id)`. Without one it returns the order service's `callerScope(undefined)`, which matches nothing.
- `readsAllPayments(context?)` – boolean. It is true only when a context exists and the caller's held rules for the `Payment` subject include `display:Payment`. The gate decides whether the caller may be sent the provider's own ids and a refund's failure reason.

## Relationships
- `src/kernel/access/query.ts` supplies `accessibleFilter`, which `callerScope` wraps.
- `src/kernel/permissions.ts` (`callerForSubject`) and `src/kernel/ability.ts` (`heldRules`) are used together in `readsAllPayments`.
- `src/modules/orders/index.ts` supplies `orderService`, which `buyerOrderScope` uses for its own-live-orders scope and its anonymous scope.
- `src/modules/payments/repository.ts` supplies `paymentRepository`, which `payerScope` uses for the owner scope.
- `src/types/auth-context.ts` (re-exported through `src/types/index.ts`) supplies the `AuthContext` type.
- The sibling services in this module (`intent`, `refunds`, `external-refunds`, `list`, `view`) are listed as graph neighbors. The file's own comments describe it as the rule "every other file here reads through." Their exact call sites aren't visible in this file.

## Notes
- Confirm and sync, and opening an intent, deliberately do not use `callerScope`. A role holding `display:Payment` would otherwise get access to everyone's payments, so `payerScope` and `buyerOrderScope` stay owner-only.
- `readsAllPayments` checks the rule by key name (`display:Payment`) rather than using `holds`, because `holds` would also return true for `read:Payment`.
- Every scope function treats a missing context as anonymous and returns a scope that matches nothing.
