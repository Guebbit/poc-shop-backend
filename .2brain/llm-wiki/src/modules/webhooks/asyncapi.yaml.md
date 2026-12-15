---
source: src/modules/webhooks/asyncapi.yaml
source_sha256: d724e4ff059babc56d073e1404659b720f8333f5f2df40c37c7db2d48558e348
context_sha256: 24a558391669cea5867cdd4de87be5a4ed011417c38e130f99ed9f0a0d36d3da
generated_at: 2026-12-14T14:50:03.443573+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/asyncapi.yaml

## Purpose
The webhooks module's AsyncAPI 3.0.0 contract: the shared half of the public event catalogue. It defines what every webhook event has in common (the subscriber server, the delivery headers, and a few copied scalar schemas). The per-event channels live in the modules that fire them.

## Key elements
- **`info`**: "Webhooks async contract", version 0.1.0.
- **`servers.subscriberEndpoint`**: a variable HTTPS server (`{subscriberHost}`, `{subscriberPath}`, defaults `example.com` and `/webhooks/inbox`). Each subscription names its own URL, so there is no fixed host. It is not a server this application runs. The application opens outbound connections to it.
- **`components.schemas.WebhookHeaders`**: the three Standard Webhooks headers every delivery carries, all required:
  - `webhook-id`: the delivery id, which subscribers dedupe on. It is shared across the fan-out and across retries.
  - `webhook-timestamp`: Unix seconds when the attempt was signed.
  - `webhook-signature`: one or more space-separated `v1,<base64 HMAC-SHA256>` values.
- **Copied scalars**: `Id`, `CurrencyCode`, `DecimalAmount` and `NonNegativeDecimalAmount`. These are copies of the OpenAPI scalars, because an AsyncAPI document cannot `$ref` an OpenAPI file.

## Relationships
- **`src/modules/users/asyncapi.webhooks.yaml`**: an example of a per-module fragment that holds that module's webhook channels. Such fragments are merged into this section, and the merged channels bind to `subscriberEndpoint` and reference `Id` and the other scalars from here.

## Notes
- This section is merged into the other AsyncAPI bundles as a `shared` section, unlike the backend-only internal queue the module also owns.
- Adding a webhook means adding one fragment in the owning module. Nothing here or in `webhooks` imports other modules' event constants. Each publishing module maps domain events to public names in its own `module.ts`.
- `GET /webhooks/events` lists events from the same fragments the bundle merges, so the catalogue and the events that can fire stay in sync.
- Every body is the Standard Webhooks envelope `{ type, timestamp, data }`. `timestamp` is when the underlying event occurred and is stable across retries. The delivery `id` is in the headers, not the body.
- `WebhookHeaders` is documentation only. Nothing in the repo generates types from message `headers`.
