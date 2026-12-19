---
source: src/modules/webhooks/openapi.yaml
source_sha256: 0677b5ac08ebd2d4aa7fe8184bcb601e62878246fe88562147c31ab6eec87d1f
context_sha256: 959107745bd03f1fb860c1e8386a590533f0fed836411f7554ecdb05ab1f78be
generated_at: 2026-12-19T12:25:38.546389+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (v0.1.0) for the webhooks module. It describes outbound webhook subscriptions, the delivery log, replay, and the public event catalogue. All operations are filed under a single `Webhooks` tag (family `Core`).

## Key elements
- **`tags`**: declares `Webhooks` with `x-family: Core`.
- **`x-error-codes` (top level)**: module-specific error codes with HTTP status and description:
  - 409: `WEBHOOK_DELIVERY_IN_PROGRESS`, `WEBHOOK_SUBSCRIPTION_LIMIT_REACHED`, `WEBHOOK_SUBSCRIPTION_ALREADY_ENABLED`, `WEBHOOK_SUBSCRIPTION_ALREADY_DISABLED`, `WEBHOOK_SUBSCRIPTION_DISABLED`.
  - 403: `WEBHOOK_EVENT_READ_REQUIRED`.
- **`/webhooks/subscriptions`**:
  - `GET` (`listWebhookSubscriptions`) lists the tenant's subscriptions. It takes `PageParam` and `PageSizeParam` from the root contract, plus `sort`, `enabled` and `autoDisabled` filters. It never returns a secret.
  - `POST` (`createWebhookSubscription`) creates a subscription and returns the ring's first secret in plaintext, once. `url` must be `https://` and must not resolve to a private, loopback or link-local address. A refusal is a 422 naming the `url` field.
- **`/webhooks/subscriptions/{id}`**:
  - `GET` (`getWebhookSubscription`) returns one subscription. It returns 404 for an id outside the tenant.
  - `PUT` (`replaceWebhookSubscription`) fully replaces url, description and eventTypes. An omitted `description` is cleared.
  - `PATCH` (`updateWebhookSubscription`) partially updates the same fields. It accepts `application/json` and `application/merge-patch+json`.
  - `PUT` and `PATCH` never touch the secret ring or the enabled state. Those have their own action routes.
- **Schemas referenced via `#/components/schemas/...`**: `WebhookSubscription`, `WebhookSubscriptionsResponse`, `WebhookSubscriptionCreated`, `WebhookSubscriptionSort`, `Create/Replace/UpdateWebhookSubscriptionRequest`.
- **Security**: each operation accepts `bearerAuth` or `apiKeyAuth` with `read|create|update:WebhookSubscription` scopes.

## Relationships
- **`shared/contracts/openapi.root.yaml`**: supplies the shared parameters (`PageParam`, `PageSizeParam`, `IdPathParam`), responses (`Unauthorized`, `Forbidden`, `NotFound`, `Conflict`, `ValidationError`) and the `Location` header, all via relative `$ref`. Judging by the comments, the bundler also adds `ETag`, `Content-Location`, `If-Match` and 412 to the paths marked `x-versioned`.
- **`src/modules/webhooks/asyncapi.yaml`**: no reference to it is visible in this part of the file.
- **`src/modules/webhooks/authorization.yaml`**: no reference is visible in this part of the file.

## Notes
- `x-versioned` is a bundler extension. `/webhooks/subscriptions` lists `[post]`. `/webhooks/subscriptions/{id}` lists `[get, put, patch, delete]`.
- Event-read checks:
  - Creating a subscription requires the caller to hold the read rule of every event in the filter. `*` requires all of them.
  - `PUT`, and a `PATCH` that carries `url` or `eventTypes`, check the stored filter and the new filter. A description-only `PATCH` is not checked. A failed check returns 403 `WEBHOOK_EVENT_READ_REQUIRED`.
  - The `WEBHOOK_EVENT_READ_REQUIRED` description says each event declares its read rule in an `x-read-rule` field of an AsyncAPI document.
- The URL safety check runs again on every delivery, because DNS can change after creation.
- Per-operation `x-error-codes` maps HTTP status to the module codes that operation can raise.
- The `sort` parameter uses JSON:API syntax (`?sort=-createdAt,url`), with `style: form` and `explode: false`.
- `autoDisabled=true` selects subscriptions the failure guard disabled (`autoDisabledAt` set). Combine it with `enabled=false` to list manual pauses.
- The file also describes the delivery log, replay, secret rotation and enable/disable action routes, and the event catalogue. Those paths are not covered here.
