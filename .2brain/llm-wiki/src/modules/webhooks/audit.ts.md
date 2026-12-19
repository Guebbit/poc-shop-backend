---
source: src/modules/webhooks/audit.ts
generated_at: 2026-12-19T12:25:02.496425+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/audit.ts

## Purpose
Declares the audit actions the webhooks module emits and registers them into the app-wide audit action type. Every write against a webhook subscription's `url` and secret ring is audited, not only deletion, because those fields are likely to come up later in data-protection questions.

## Key elements
- `webhooksAuditActions`: a `const` object mapping action keys to dotted string values.
  - Admin subscription actions: `created`, `updated`, `enabled`, `disabled`, `secret_rotated`, `secret_removed` and `deleted`. All use the `admin.webhook_subscription.*` prefix.
  - Admin delivery action: `admin.webhook_delivery.replayed`.
  - System action: `system.webhook_subscription.auto_disabled`. No request caller triggers it. It is recorded with `actorUserId: 'system'`.
- `AuditActionMap` augmentation: a `declare module '@infrastructure/observability/audit'` block that adds a `webhooks` key. Its type is the union of the values in `webhooksAuditActions`.

## Relationships
- `src/modules/webhooks/services/attempt.ts`: its consecutive-failure streak decides the auto-disable, which is the source of `SYSTEM_WEBHOOK_SUBSCRIPTION_AUTO_DISABLED`.
- `src/modules/webhooks/services/subscriptions.ts` and `src/modules/webhooks/services/deliveries.ts`: the services that manage subscriptions and deliveries. They are the natural emitters of the admin subscription actions and the delivery replay action. This file doesn't show the call sites.
- `src/modules/webhooks/tests/integration/delivery.test.ts` and `src/modules/webhooks/tests/integration/subscription-lifecycle.test.ts`: integration tests in the same module, listed as graph neighbors. This file doesn't show what they assert.
- `@infrastructure/observability/audit`: the module whose `AuditActionMap` interface this file extends.

## Notes
- The doc comment points to `modules/account/audit.ts` for the reasoning behind declaring actions by augmentation.
- The `system.` prefix marks actions with no request caller. `'system'` is the recorded actor, so the audit trail doesn't blame whichever worker process ran the failing delivery.
- `as const` keeps the values as literal types, which is what lets the `AuditActionMap` entry be a precise union.
- The file has no runtime logic beyond the constant. The augmentation is type-only.
