---
source: src/modules/orders/friends/payments.ts
source_sha256: ab0b0c544732f7424db2aaf6fbd003d3a41c8bb3a0861a600e94697e73a7d95c
context_sha256: 4b69ae4168a9ab8a5f4154079715f8878b88561bd065fecadef32270b56ae5e7
generated_at: 2026-12-15T06:20:27.285423+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/friends/payments.ts

## Purpose
Declares the single `orders` write operation that the `payments` module is allowed to call. A settled payment is the only thing that moves an order to `paid`, which is why `payments` is the "friend" here. The file is a narrow, explicit re-export, not a general API.

## Key elements
- `markPaid`: re-exported from `../services/status`. It is the only export, and the file defines no logic of its own.

## Relationships
- `src/modules/orders/services/status.ts`: the source of `markPaid`. This file only re-exports it.
- Several integration and contract tests are graph neighbors. They cover orders (`outbox`, `timeline`, the API contract), invoicing (issue, correct, download, reencrypt, retention, the API contract) and delivery (`service.test.ts`). The file's content doesn't show how they use it. They are probably related through this export or through the order-to-paid flow.

## Notes
- The module doc points to `docs/understand/strategic-ddd.md` (section "Published language — the barrel").
- To let `payments` do more in `orders`, you would add an explicit export here. This is how the "friend" boundary stays narrow.
