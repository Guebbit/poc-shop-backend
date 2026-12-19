---
source: src/modules/webhooks/asyncapi.yaml
source_sha256: d724e4ff059babc56d073e1404659b720f8333f5f2df40c37c7db2d48558e348
context_sha256: 3ee7f8a3c485cb992230ffe9acb4e0310c024cdd5f49768e3d5c34ddcab77c28
generated_at: 2026-12-19T12:24:51.795869+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/asyncapi.yaml

## Purpose
The shared half of the webhooks module's public event catalogue, written as an AsyncAPI 3.0.0 document ("Webhooks async contract"). It defines what every webhook event has in common: the subscriber server, the delivery headers, and a few copied scalar schemas. The per-event channels live in the modules that fire them.

## Key elements
- **`servers.subscriberEndpoint`**: a variable HTTPS server (`{subscriberHost}`, `{subscriberPath}`, defaults `example.com` and `/webhooks/inbox`). Each subscription names its own URL, so no fixed host exists. The application opens this connection outbound, unlike the other sections' servers.
- **`components.schemas.WebhookHeaders`**: the three Standard Webhooks headers, all required.
  - `webhook-id` is the id a subscriber dedupes on. It is shared across the subscriptions an event fans out to, and across retries of one delivery.
  - `webhook-timestamp` is Unix seconds when the attempt was signed.
  - `webhook-signature` holds one or more space-separated `v1,<base64 HMAC-SHA256>` values.
- **`components.schemas.Id`, `CurrencyCode`, `DecimalAmount`, `NonNegativeDecimalAmount`**: scalars copied from the OpenAPI document. Webhook fragments reference them once merged.
- The header comment also documents the body shape: a Standard Webhooks envelope `{ type, timestamp, data }`. `id` is not repeated in the body.

## Relationships
- **`src/modules/users/asyncapi.webhooks.yaml`**: an example of a publishing module's fragment. Each module owns its channels in its own `asyncapi.webhooks.yaml`, and those fragments are merged into this section. They bind to `subscriberEndpoint` and `$ref` the scalar schemas defined here. The header comment names `notes` as the fragment to copy, not `users`, so this page doesn't say which events the users fragment declares.
- **`src/modules/webhooks/openapi.yaml`**: the source of the `Id`, `CurrencyCode` and amount scalars. They are copied here because an AsyncAPI document cannot `$ref` an OpenAPI file.

## Notes
- This file has no channels. A new webhook means a new fragment in the owning module, not an edit here.
- `GET /webhooks/events` lists events from the registered modules' fragments, the same files the bundle merges. The catalogue and the events that can fire therefore cannot drift apart.
- Publishing modules own the mapping from domain event to public name in their own module definitions. Neither this file nor the webhooks module imports the other module's event constants.
- The scalar copies must be kept in sync with the OpenAPI originals by hand.
- Nothing in the repo generates types from a message's `headers`, so `WebhookHeaders` is documentation for subscribers.
