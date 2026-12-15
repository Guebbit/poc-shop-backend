---
source: src/modules/webhooks/audit.ts
generated_at: 2026-12-14T14:50:15.234249+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/audit.ts

## Purpose
Declares the audit action vocabulary owned by the webhooks module and registers it into the app-wide `AuditActionMap` type through TypeScript module augmentation. Every write against a webhook subscription (its `url` and secret ring) is audited, not only deletion, because data-protection questions may later be asked about them.

## Key elements
- `webhooksAuditActions`: a `const` object mapping action keys to dotted string values:
  - `ADMIN_WEBHOOK_SUBSCRIPTION_CREATED`, `ADMIN_WEBHOOK_SUBSCRIPTION_UPDATED`, `ADMIN_WEBHOOK_SUBSCRIPTION_ENABLED`, `ADMIN_WEBHOOK_SUBSCRIPTION_DISABLED`, `ADMIN_WEBHOOK_SUBSCRIPTION_SECRET_ROTATED`, `ADMIN_WEBHOOK_SUBSCRIPTION_SECRET_REMOVED` and `ADMIN_WEBHOOK_SUBSCRIPTION_DELETED`, with values like `admin.webhook_subscription.created`.
  - `ADMIN_WEBHOOK_DELIVERY_REPLAYED` (`admin.webhook_delivery.replayed`).
  - `SYSTEM_WEBHOOK_SUBSCRIPTION_AUTO_DISABLED` (`system.webhook_subscription.auto_disabled`), for actions with no caller behind them.
- `declare module '@infrastructure/observability/audit'`: augments `AuditActionMap` with a `webhooks` entry typed as the union of all values in `webhooksAuditActions`.

## Relationships
- `src/modules/webhooks/services/attempt.ts` is named in the source as the origin of the `system.` auto-disable action. Its consecutive-failure streak triggers it, not a request.
- `src/modules/webhooks/services/subscriptions.ts` and `src/modules/webhooks/services/deliveries.ts` are neighbors in the dependency graph. The file's content shows no direct interaction with them. The `admin.` actions cover subscription lifecycle and delivery replay, which fit those services.
- `src/modules/webhooks/tests/integration/delivery.test.ts` and `src/modules/webhooks/tests/integration/subscription-lifecycle.test.ts` are related in the graph. Nothing in this file refers to them directly.
- The header comment points to `modules/account/audit.ts` for the rationale behind declaring actions by augmentation. That file is not a graph neighbor.

## Notes
- The `admin.` / `system.` prefix marks whether a request caller or the system initiated the action. For `system.` actions, `actorUserId: 'system'` is the intended actor value. This avoids attributing the action to whichever worker process ran the failing delivery.
- The file has no runtime logic beyond the constants. The `AuditActionMap` augmentation is type-level only.
