---
source: src/modules/webhooks/openapi.yaml
generated_at: 2026-12-14T14:54:23.488528+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract for the `webhooks` module (version `0.1.0`). It describes outbound webhook subscriptions, the delivery log, replay, and the public event catalogue. All operations are tagged `Webhooks` (family `Core`).

## Key elements
- **`x-error-codes` (top level):** module error catalogue mapping each code to an HTTP status and description:
  - `WEBHOOK_DELIVERY_IN_PROGRESS` (409)
  - `WEBHOOK_SUBSCRIPTION_LIMIT_REACHED` (409)
  - `WEBHOOK_SUBSCRIPTION_ALREADY_ENABLED` (409)
  - `WEBHOOK_SUBSCRIPTION_ALREADY_DISABLED` (409)
  - `WEBHOOK_EVENT_READ_REQUIRED` (403)
  - `WEBHOOK_SUBSCRIPTION_DISABLED` (409)
- **`/webhooks/subscriptions`:**
  - `GET` (`listWebhookSubscriptions`): paginated list using shared `PageParam` and `PageSizeParam`. It also takes a `sort` query param (JSON:API style, e.g. `-createdAt,url`) and `enabled` and `autoDisabled` boolean filters. It never returns secrets.
  - `POST` (`createWebhookSubscription`): creates a subscription and returns the first secret in plaintext, once. It returns 201 with a `Location` header and a `WebhookSubscriptionCreated` body. The URL must be `https://` and must not resolve to a private, loopback or link-local address. It can fail with 403 `WEBHOOK_EVENT_READ_REQUIRED` or 409 `WEBHOOK_SUBSCRIPTION_LIMIT_REACHED`.
- **`/webhooks/subscriptions/{id}`:**
  - `GET` (`getWebhookSubscription`)
  - `PUT` (`replaceWebhookSubscription`): full replace of url, description and eventTypes. An omitted `description` is cleared.
  - `PATCH` (`updateWebhookSubscription`): partial update. It accepts `application/json` and `application/merge-patch+json`.
  - The shown content cuts off during the `PATCH` responses. Further operations in the file (action routes for secrets, enable/disable, deliveries, replay and events) are referenced in descriptions, but their definitions are not shown here.
- **Schemas** referenced via `#/components/schemas/...`: `WebhookSubscription`, `WebhookSubscriptionsResponse`, `WebhookSubscriptionCreated`, `WebhookSubscriptionSort`, `CreateWebhookSubscriptionRequest`, `ReplaceWebhookSubscriptionRequest`, `UpdateWebhookSubscriptionRequest`.
- **Security:** each operation lists `bearerAuth` and `apiKeyAuth`, both with scopes of the form `read|create|update:WebhookSubscription`.
- **Vendor extensions:**
  - `x-versioned` lists the methods that get optimistic-concurrency treatment. On the collection it is `[post]`, which adds `ETag` and `Content-Location` to the 2xx responses. On `/{id}` it is `[get, put, patch, delete]`, which adds an `If-Match` parameter and a 412 response to the writes, and `ETag` to the 200 responses. This is done by a bundler.
  - Per-operation `x-error-codes` maps HTTP status to the module codes that status can carry.

## Relationships
- Neighbor `src/modules/webhooks/authorization.yaml` sits in the same module. This file's `security` scopes (`read|create|update:WebhookSubscription`) are the permission names it would define or govern. Its contents aren't visible here, so the exact link isn't confirmed.

## Notes
- **Secrets:** plaintext secrets appear only in the response of the call that minted them (`POST /webhooks/subscriptions`, or `POST .../{id}/secrets`). Read endpoints never return them.
- **URL checks:** the host is resolved at create time. `PUT` and `PATCH` repeat the check when `url` changes, and it runs again on every delivery. A refusal is a 422 with `errors[].details` of `{ field: url }` and no reason.
- **Event read rule:** creating a subscription requires the caller to hold the read rule for every event in its filter (`*` needs all). `PUT`, and `PATCH` carrying `url` or `eventTypes`, must satisfy the rule for both the stored and the new filter. A description-only `PATCH` is not checked. The failure is 403 `WEBHOOK_EVENT_READ_REQUIRED`.
- **Tenancy:** a subscription id from another tenant returns 404, indistinguishable from one that never existed.
- **`PUT` and `PATCH`:** neither changes the secret ring or the enabled state. Those use separate action routes.
- **External references:** the file points to shared definitions in `../../../shared/contracts/openapi.root.yaml` (parameters, responses and the `Location` header) and mentions `asyncapi.public.yaml`, where each event declares its read rule in `x-read-rule`.
