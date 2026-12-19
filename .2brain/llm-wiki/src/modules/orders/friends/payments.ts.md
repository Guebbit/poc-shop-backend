---
source: src/modules/orders/friends/payments.ts
source_sha256: ab0b0c544732f7424db2aaf6fbd003d3a41c8bb3a0861a600e94697e73a7d95c
context_sha256: 97e6365b0bdcba7f77cd640266d7b733ccdc355048f1f5d7ebc863a1cd653ac1
generated_at: 2026-12-19T11:42:19.369179+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/friends/payments.ts

## Purpose
Declares the `payments` module's "friend" access to the `orders` module. It re-exports the single `orders` write operation that `payments` is allowed to call. The reason given in the file is that a settled payment is the only thing that moves an order to `paid`.

## Key elements
- `markPaid`: re-exported from `../services/status`. This file adds no logic of its own.

## Relationships
- **`src/modules/orders/services/status.ts`**: defines `markPaid`, which this file re-exports.
- **`src/modules/payments/services/settlement.ts`**: the `payments` side of the friendship. Its presence as a graph neighbor suggests it is the consumer, but this file doesn't show how it calls `markPaid`.
- **Test files** (the orders contract, outbox and timeline tests, plus the delivery and invoicing integration and contract tests): linked in the dependency graph. The file doesn't show how they use it.

## Notes
- Keep this surface minimal. The header describes it as the one `orders` write `payments` may call, so adding exports widens what `payments` can do to `orders`.
- The header points to `docs/understand/strategic-ddd.md` (section "Published Language — the barrel") for the design rationale.
