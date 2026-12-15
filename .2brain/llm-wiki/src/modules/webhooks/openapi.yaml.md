---
source: src/modules/webhooks/openapi.yaml
source_sha256: 0677b5ac08ebd2d4aa7fe8184bcb601e62878246fe88562147c31ab6eec87d1f
context_sha256: dd2879c0b6b3c98271e07687e8a9ff9ba7fdc910c6f5a96b983d7b6b4bcc90cf
generated_at: 2026-12-15T06:34:21.348525+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/openapi.yaml

## Purpose
This is the OpenAPI 3.1.0 contract (version `0.1.0`) for the webhooks module. It defines the HTTP API for outbound webhook subscriptions, the delivery log, replay, and the public event catalogue. Its operations are filed under a single `Webhooks` tag (`x-family: Core`).

## Key elements
- **`tags`**: declares `Webhooks` as the only tag the module's operations use.
- **`x-error-codes` (module level)**: the module's error catalogue, each with an HTTP status:
  - `WEBHOOK_DELIVERY_IN_PROGRESS` (409)
  - `WEBHOOK_SUBSCRIPTION_LIMIT_REACHED` (409)
  - `WEBHOOK_SUBSCRIPTION_ALREADY_ENABLED` (409)
  - `WEBHOOK_SUBSCRIPTION_ALREADY_DISABLED` (409)
  - `WEBHOOK_SUBSCRIPTION_DISABLED` (409)
  - `WEBHOOK_EVENT_READ_REQUIRED` (403)
- **`/webhooks/subscriptions`**
  - `GET` (`listWebhookSubscriptions`) lists the tenant's subscriptions. It takes page and page-size params, a JSON:API-style `sort` (`-createdAt,url`), and `enabled` and `autoDisabled` filters. It never returns a secret.
  - `POST` (`createWebhookSubscription`) creates a subscription and returns the first secret in plaintext, once. It returns 201 with a `Location` header. Per-operation `x-error-codes` map 403 to `WEBHOOK_EVENT_READ_REQUIRED` and 409 to `WEBHOOK_SUBSCRIPTION_LIMIT_REACHED`.
- **`/webhooks/subscriptions/{id}`**
  - `GET` (`getWebhookSubscription`) fetches one subscription.
  - `PUT` (`replaceWebhookSubscription`) replaces url, description and eventTypes. An omitted `description` is cleared.
  - `PATCH` (`updateWebhookSubscription`) updates those fields partially. It accepts `application/json` and `application/merge-patch+json`.
  - The visible content mentions further routes (secret rotation via `POST .../{id}/secrets`, enable/disable actions, deliveries, events). Their definitions are not shown here.
- **Schemas** referenced under `#/components/schemas/`: `WebhookSubscription`, `WebhookSubscriptionsResponse`, `WebhookSubscriptionCreated`, `WebhookSubscriptionSort`, `CreateWebhookSubscriptionRequest`, `ReplaceWebhookSubscriptionRequest` and `UpdateWebhookSubscriptionRequest`.
- **Security**: each operation lists `bearerAuth` and `apiKeyAuth` with scopes such as `read:WebhookSubscription`, `create:WebhookSubscription` and `update:WebhookSubscription`.

## Relationships
- `src/modules/webhooks/authorization.yaml` is the only graph neighbor. The scopes used here (`read:`, `create:`, `update:WebhookSubscription`) are presumably defined there, but nothing in the visible content confirms it.

## Notes
- Shared parameters, responses and headers (such as `PageParam`, `IdPathParam`, `Unauthorized` and `ValidationError`) are `$ref`'d from a shared root contract outside this module. The `WEBHOOK_EVENT_READ_REQUIRED` description also refers to an `x-read-rule` declared per event in a public AsyncAPI file.
- `x-versioned` on a path is an instruction to the bundler. On `/webhooks/subscriptions` it lists `[post]` and adds `ETag` and `Content-Location` to the 2xx answers. On `/webhooks/subscriptions/{id}` it lists `[get, put, patch, delete]` and adds an `If-Match` parameter and a 412 response to the writes, plus `ETag` to the 200s. Those parts are not written out in the file.
- Secrets appear in plaintext only in the response of the call that minted them. Reads never include them.
- `url` must be `https://` and must not resolve to a private, loopback or link-local address. A refusal is a 422 with `errors[].details` `{ field: url }`. The check runs on create, on `PUT` and on `PATCH` when `url` changes. It also runs again on every delivery.
- Creating or changing a subscription's `url` or `eventTypes` requires the caller to hold the read rule of every event involved. For `PUT` and `PATCH`, that means events in both the stored and the new filter. A description-only `PATCH` is not checked.
- `PUT` and `PATCH` never change the secret ring or the enabled state. Those have their own action routes.
- A 404 is returned both for ids that don't exist and for ids belonging to another tenant.
