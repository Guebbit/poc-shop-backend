---
source: src/modules/webhooks/asyncapi.internal.yaml
source_sha256: ae103f36cac5f1a59e6c59d6320b4202c79026ccfcf6083da3bd6d55af98a89c
context_sha256: e4e9356007140c8ca962b102b84af863d6d7c564ca6c911f8019d495903967ae
generated_at: 2026-12-14T14:49:51.203023+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/asyncapi.internal.yaml

## Purpose
Declares the webhooks module's private AsyncAPI fragment: the `worker.webhook.deliver` RabbitMQ queue used for outbound webhook delivery jobs. It is separate from the module's public event catalogue and is merged only into the backend bundle, never into the public one. It is a `backend`-only section, so the paired frontend never sees it.

## Key elements
- **Channel `worker.webhook.deliver`**: binds to the `rabbitmqLocal` server and carries `WebhookDeliverJobMessage`. The `webhooks` module's subscriber enqueues one message per matching subscription, and the webhook worker consumes it.
- **Operation `workerWebhookDeliverPublish`** (`action: receive`): enqueues one subscription's delivery attempt for a domain event. One event fanned out to N subscriptions produces N messages. A slow or dead endpoint therefore delays only its own deliveries.
- **Operation `workerWebhookDeliverConsume`** (`action: send`): the worker signs the payload (Standard Webhooks format), resolves and validates the target through the SSRF guard, POSTs with a hard timeout, and records the outcome on the delivery row. A failure schedules `nextAttemptAt` for the retry sweep instead of requeueing.
- **Message `WebhookDeliverJobMessage`** ("Webhook delivery job"): its payload is `WebhookDeliverJobPayload`.
- **Schema `WebhookDeliverJobPayload`**: an object with one required string field, `deliveryId`, and `additionalProperties: false`. `deliveryId` is the key of the `webhookdeliveries` row, which is created `pending` before the job is published.

## Relationships
- **`src/modules/webhooks/module.yaml`**: the neighboring module definition for the same `webhooks` module. This file describes the module's private queue, and the description says the module's subscriber is the producer.

## Notes
- This is a fragment, not a complete document. It declares no `asyncapi`, `info`, or `servers`, and it is deliberately excluded from the `lint:asyncapi:modules` glob. The `rabbitmqLocal` server is already declared by the shared `workers` section, so redeclaring it here would collide when the sections merge (the merge refuses duplicate keys on purpose). It is validated only as part of the bundled output (`npm run lint:asyncapi`).
- **Claim Check pattern**: the message carries only `deliveryId`. The delivery row holds `subscriptionId`, `eventId`, `eventType`, the payload and the current `attempt`. Nothing can go stale on a replay, and the event payload is not stored twice in the broker.
- Because the row exists as `pending` before publishing, `GET /webhooks/deliveries` shows it immediately, and a lost message still leaves a queryable trace.
- The `receive` and `send` actions are written from the channel's point of view, so `workerWebhookDeliverPublish` is the enqueue side and `workerWebhookDeliverConsume` is the worker side. Their names describe the roles.
