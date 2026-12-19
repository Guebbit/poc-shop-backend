---
source: src/modules/webhooks/audit.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:33:53.451314+00:00
=======
source_sha256: b2dce05d0710745547e33fc905623b023832deee4afb5ea6671bbe2975ab40fc
context_sha256: a4e1b742ee3efb608a53cb74beb725e43736dc477977b7ab8e0c054f862b2bfa
generated_at: 2026-12-19T06:25:43.267396+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/audit.ts

## Purpose
<<<<<<< HEAD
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
=======
Declares the audit actions the webhooks module emits and registers them into the app-wide audit action type. Every write against a webhook subscription is audited, not only the destructive one. The subscription's `url` and secret ring are the kind of data a later data-protection question would target. The file follows the augmentation pattern explained in `src/modules/account/audit.ts`.

## Key elements
- **`webhooksAuditActions`**: a `const` object mapping action keys to dotted string values.
  - Subscription lifecycle actions, all under `admin.webhook_subscription.*`: `created`, `updated`, `enabled`, `disabled`, `secret_rotated`, `secret_removed` and `deleted`.
  - `ADMIN_WEBHOOK_DELIVERY_REPLAYED` (`admin.webhook_delivery.replayed`) for delivery replays.
  - `SYSTEM_WEBHOOK_SUBSCRIPTION_AUTO_DISABLED` (`system.webhook_subscription.auto_disabled`) for automatic disabling.
- **`AuditActionMap` augmentation**: a `declare module '@infrastructure/observability/audit'` block that adds a `webhooks` entry. Its type is the union of all values in `webhooksAuditActions`.

## Relationships
- `src/modules/webhooks/services/attempt.ts` is named in the source as the origin of the `system.` auto-disable action. Its own consecutive-failure streak triggers it, not a request.
- `src/modules/webhooks/services/subscriptions.ts` and `src/modules/webhooks/services/deliveries.ts` are the likely emitters of the `admin.*` subscription and delivery-replay actions. This file only declares them and doesn't show who emits them.
- The two integration tests (`src/modules/webhooks/tests/integration/delivery.test.ts`, `src/modules/webhooks/tests/integration/subscription-lifecycle.test.ts`) are graph neighbors. This file doesn't show what they assert.
- `@infrastructure/observability/audit` is the module whose `AuditActionMap` interface this file extends.

## Notes
- The `system.` prefix marks an action with no caller. For the auto-disable action, `actorUserId: 'system'` records this explicitly. The action is not attributed to whichever worker process ran the failing delivery.
- The file has no runtime logic beyond the constant. The type registration is compile-time only.
- Adding a new action means adding it to `webhooksAuditActions`. The `AuditActionMap` union then picks it up automatically.
>>>>>>> core
