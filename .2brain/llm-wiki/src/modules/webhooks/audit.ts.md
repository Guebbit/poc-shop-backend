---
source: src/modules/webhooks/audit.ts
generated_at: 2026-12-15T06:33:53.451314+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/audit.ts

## Purpose
Declares the audit action vocabulary for the webhooks module and registers it with the app-wide audit type system through TypeScript module augmentation. Every write against a subscription (not only deletion) is audited, because a subscription's `url` and secret ring are things a data-protection question may later be asked about.

## Key elements
- `webhooksAuditActions`: a `const` object mapping action keys to dotted string values:
  - `admin.webhook_subscription.*`: `created`, `updated`, `enabled`, `disabled`, `secret_rotated`, `secret_removed`, `deleted`.
  - `admin.webhook_delivery.replayed`.
  - `system.webhook_subscription.auto_disabled`: a system-originated action (see Notes).
- `AuditActionMap` augmentation: declares `AuditActionMap.webhooks` in `@infrastructure/observability/audit` as the union of all values in `webhooksAuditActions`.

## Relationships
- `src/modules/webhooks/services/attempt.ts`: the source of the `SYSTEM_WEBHOOK_SUBSCRIPTION_AUTO_DISABLED` action. Its consecutive-failure streak triggers the auto-disable.
- `src/modules/webhooks/services/subscriptions.ts` and `src/modules/webhooks/services/deliveries.ts`: graph neighbors that presumably emit the `admin.*` actions. The file itself does not show how they use them.
- `src/modules/webhooks/tests/integration/delivery.test.ts` and `src/modules/webhooks/tests/integration/subscription-lifecycle.test.ts`: graph neighbors on the test side. The file does not show what they assert.

## Notes
- The `system.` prefix marks actions with no caller behind them. For the auto-disable, `actorUserId: 'system'` is recorded rather than attributing the action to whichever worker process ran the failing delivery.
- `as const` keeps the values as literal types, so the augmented union stays exact. Adding an action here widens the `webhooks` entry in `AuditActionMap` automatically.
- The module doc comment points to `modules/account/audit.ts` for why actions are declared by augmentation.
