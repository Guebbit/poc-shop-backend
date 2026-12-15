---
source: src/modules/payments/module.yaml
source_sha256: 7285145a7ce6991224b38c840e4ab04cacf0a87f7b348052b569bd77765ab539
context_sha256: 6830dfaf11190fd29fb020b060832f69abf780fff39d12e442e2e96e769f90bb
generated_at: 2026-12-14T13:39:54.747883+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/module.yaml

## Purpose
Declarative manifest for the `payments` module: it describes "an order's money, behind a provider port." It declares the module's classification, its dependencies on other modules, its rate-limit budgets, and its scheduled background jobs.

## Key elements
- **Metadata**: `subdomain: supporting`, `tags: [tier:shop]`.
- **`dependsOn`**:
  - `orders`: a payment freezes an order's total, and a refunding cancel opens the refund.
  - `shop`: the zone in which a transfer's pay-by deadline is printed.
- **`rateLimits`** (each has a name, namespace, env var, default max, window, bounds text, and an `audited` flag):
  - `paymentWebhook`: limits refused deliveries to `POST /payments/webhook/{provider}`, per address block. Default is 60 per shared window, set by `NODE_PAYMENT_WEBHOOK_RATE_LIMIT_MAX`. A verified delivery is refunded. `audited: false`.
  - `paymentsConfirmAttempts`: limits attempts at `POST /payments/:id/confirm` regardless of outcome. Default is 5 per hour, set by `NODE_PAYMENT_CONFIRM_RATE_LIMIT_MAX`.
  - `paymentsConfirmDeclines`: limits genuine DECLINEs on confirm, counted apart from the route's other 409. Default is 3 per hour, set by `NODE_PAYMENT_DECLINE_RATE_LIMIT_MAX`.
  - `paymentsConfirmDeclinesBlock`: limits genuine DECLINEs from one address block across accounts, which targets card testing. Default is 10 per hour, set by `NODE_PAYMENT_DECLINE_BLOCK_RATE_LIMIT_MAX`.
  - `paymentsIntentSync`: a pooled limit on `POST /payments` and `POST /payments/:id/sync`, since each reaches the provider. Default is 30 per hour, set by `NODE_PAYMENT_INTENT_RATE_LIMIT_MAX`.
- **`jobs`**:
  - `reapPayments` (`reap:payments`): runs daily at `15 2 * * *`. Deletes abandoned (never-settled) payment attempts past their retention window.
  - `sweepPaymentEffects` (`sweep:payment-effects`): runs every 5 minutes (`*/5 * * * *`) with `staleAfter: 1800`. Retries refunds the provider has not answered, and settles unsettled payments whose webhook never arrived.

## Relationships
- `src/modules/payments/module.ts` is the sibling implementation file for this module. This manifest holds the declarative config, and the file content here doesn't show how `module.ts` consumes it.
- The `dependsOn` entries name the `orders` and `shop` modules.

## Notes
- `windowMs: shared` on the webhook limit uses the shared browsing window. The other four are fixed at 3,600,000 ms (one hour), because a comment in the file says the duration is part of what the budget means.
- Only the webhook limit is `audited: false`. The file's stated reason is that a forged flood would bury the audit trail. The refusal metric and the signature-failure alert still fire.
- The 5-minute sweep interval is chosen to sit well inside the 30-minute reservation hold that a stuck `commit` would otherwise outlive, and this matches `staleAfter: 1800` (seconds).
