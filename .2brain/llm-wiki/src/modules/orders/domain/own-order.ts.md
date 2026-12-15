---
source: src/modules/orders/domain/own-order.ts
source_sha256: eefe9fb40564295de06febd1c48eacbcc1f36d4a034e6e7b317663b2749e6cf5
context_sha256: 3518f772e2e04e7b7b26fa6bfee9cc758169cc8ba81ff424f463e11a1330f8b1
generated_at: 2026-12-14T13:20:14.489654+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/own-order.ts

## Purpose
Defines a pure helper that decides whether the caller of a money step is the order's own buyer. If so, it returns an audit flag. The step is still allowed, because a customer who is staff is trusted with their own order. The flag is recorded so a review can spot self-dealing at a glance.

## Key elements
- `ownOrderFlag(context, ownerId)` is the only export.
  - It takes `context: CallerContext | undefined` and `ownerId: string | null | undefined`.
  - It returns `{ ownOrder: true }` when all of these hold:
    - a context exists;
    - `context.caller.system` is falsy;
    - `ownerId` is truthy;
    - `context.caller.id === ownerId`.
  - Otherwise it returns `{}`.
  - The return type is `{ ownOrder?: true }`, so callers can spread the result into audit metadata.

## Relationships
- It imports the `CallerContext` type from `@types`, which maps to `src/types/auth-context.ts` and `src/types/index.ts`.
- The neighbor files are:
  - `src/modules/orders/domain/index.ts`
  - `src/modules/orders/services/cancel.ts`
  - `src/modules/payments/services/offline.ts`
  - `src/modules/payments/services/refund-settlement.ts`
  - `src/modules/payments/services/refunds.ts`
  - `src/modules/returns/services/decide.ts`
  - `src/modules/returns/services/proof.ts`
  - `src/modules/returns/services/receive.ts`
  - `src/modules/orders/tests/unit/own-order.test.ts`
- The order, payment and return services are the money steps the doc comment refers to. The file doesn't show how each one uses the flag.
- `src/modules/orders/domain/index.ts` is a neighbor, most likely a re-export. The file content doesn't confirm this.
- `src/modules/orders/tests/unit/own-order.test.ts` is the unit test.

## Notes
- The function is pure. It reads only its arguments and does no I/O.
- Each of these returns no flag:
  - an `undefined` context (a path with no request behind it);
  - the system actor;
  - an order with no owner (`null`, `undefined` or an empty string).
- The flag is only metadata. It never blocks a step.
- Audit records can be filtered with `GET /audit?flag=ownOrder`.
- More detail is in `docs/modules/orders.md#the-own-order-audit-flag`.
