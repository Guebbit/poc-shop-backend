---
source: src/modules/webhooks/transport/webhook-signing.ts
source_sha256: 510a8799af1036c9b790691b72a8ca62e0a20de0d3197b9ddb02a0b3aa2b854c
context_sha256: 2e67a9b1031aeb3eb79b864937da04a714060ce52a19be8a83401c9a1a015d01
generated_at: 2026-12-14T15:02:40.724042+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/transport/webhook-signing.ts

## Purpose
Signs outgoing webhook deliveries per the Standard Webhooks spec, hand-rolled on `node:crypto` instead of the `standardwebhooks` npm package. It is signing-only: this codebase sends webhooks and never verifies them. A verifier exists only in `src/modules/webhooks/tests/verify-signature.fixture.ts`, to check that the two sides of the spec agree.

## Key elements
- `signWebhookPayload(input)` — the sole runtime export. Resolves the timestamp, signs once per secret, and returns `{ headers }` holding `webhook-id`, `webhook-timestamp` and `webhook-signature`. Multiple signatures are space-separated in the one header.
- `SignWebhookPayloadInput` — input shape:
  - `id`
  - optional `timestamp` (`Date`, or a bare number meaning unix seconds; defaults to now)
  - `body` (`string | Buffer`)
  - `secrets: string[]`
- `WebhookSignatureHeaders` — the three-header output type, with string values.
- `computeV1Signature` (internal) — HMAC-SHA256 over `${id}.${timestamp}.${body}`, returned as `v1,<base64>`. It is the single place the signed content is built, and the doc comment says the test verifier shares it.
- `decodeSecret` (internal) — strips an optional `whsec_` prefix, then base64-decodes the remainder into the HMAC key bytes.
- `toUnixSeconds` (internal) — converts `Date`, number or `undefined` to unix seconds. A `Date` or "now" is floored; a bare number is used as-is.

## Relationships
- `webhook-delivery.ts` (same directory) is the neighbor that would sign payloads before sending. This page only shows the file's own exports, so the precise call is not visible here.
- `src/modules/webhooks/tests/unit/webhook-signing.test.ts` is the unit test for this module.
- `src/infrastructure/config/fields.ts` is a graph neighbor, but this file imports nothing from it. Its secret and config values reach this file only through the `secrets` input.

## Notes
- The body is signed as raw bytes and never re-serialized. Callers must pass exactly the bytes they send, or consumers' verification will fail.
- A secret is base64-decoded, not used as its UTF-8 string bytes. This is what makes it interoperable with other Standard Webhooks libraries. The `whsec_` prefix is optional here.
- Pass more than one secret only during rotation. Every secret in the ring signs, so old and new consumers both verify during the overlap.
- With an empty `secrets` array, the `webhook-signature` header is an empty string. The file does not guard against this.
- The `body` is passed to `hmac.update` as-is, to avoid re-encoding it by concatenating it with the id/timestamp prefix.
