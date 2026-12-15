---
source: src/modules/payments/providers/webhook-signature.ts
source_sha256: 063137febfe70cffd81ad1fd62fdf94acd3916cac8fd86283d7bab497218a73e
context_sha256: 3bba54a0d04882af40bbd461a3180168dd8ac900674db7c45fed51e22b2c4eda
generated_at: 2026-12-14T13:41:11.298984+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/providers/webhook-signature.ts

## Purpose
Defines the signature scheme shared by all PSP webhooks: an HMAC-SHA256 over `<timestamp>.<raw body>`, sent in one header, compared in constant time, and rejected when the timestamp is too old. It is a separate file because providers use the verify half, while the demo and tests use the sign half. A real provider's own verifier (e.g. `stripe.webhooks.constructEvent`) can replace the verify half, and this file stays the reference for what that verifier must do.

## Key elements
- `WEBHOOK_SIGNATURE_HEADER` — the header name, `payment-signature` (lower-case, because Node normalises incoming header names).
- `WebhookRejected` — an error for a delivery the app refuses to act on. It covers a bad signature and, when thrown elsewhere by a provider's `parseWebhook`, an unparseable body or an event with no id. The controller answers it with 400, never 500. Its `signatureFailure` flag (default `false`) marks a signature failure, as opposed to a provider's own malformed event.
- `signWebhookPayload(rawBody, timestamp?)` — builds a header of the form `t=<ts>,v1=<hex>`. The timestamp defaults to now, and the first secret in the ring signs.
- `verifyWebhookSignature(rawBody, header)` — returns nothing and throws `WebhookRejected` (with `signatureFailure` set) when verification fails. Its steps:
  1. Reject headers longer than 200 characters before any parsing.
  2. Parse the `t` and `v1` pairs. At most 4 `v1` values are read.
  3. Reject a non-finite timestamp, no `v1` values, or any empty `v1`.
  4. Reject a timestamp more than 300 seconds from now, in either direction.
  5. Compute one digest per ring secret and compare it against every provided value, lower-cased.
- Internal helpers: `secrets()` returns the non-empty secret ring; `digest()` computes the HMAC hex.

## Relationships
- `src/modules/payments/config.ts` — supplies `paymentWebhookSecrets()`, the secret ring.
- `src/infrastructure/security/constant-time.ts` — supplies `constantTimeEqual`, used for every signature comparison.
- `src/modules/payments/controllers/post-payment-webhook.ts` — the webhook route. It maps `WebhookRejected` to a 400 and logs the error's message as the headline.
- `src/modules/payments/providers/index.ts` — the providers that verify deliveries and throw `WebhookRejected` from their own parsing.
- Signers: the fake provider double (`scenarios/support/doubles/payments/fake.ts`), `tests/support/webhook-receiver.ts`, and the webhook and provider tests listed as neighbours. The file's docs say the demo and the tests sign deliveries with `signWebhookPayload`, because there is no other way to build one that verifies.

## Notes
- Verify against the raw bytes as received, never a re-serialised object.
- A missing secret ring throws a plain `Error` (`NODE_PAYMENT_WEBHOOK_SECRET is not set`), not `WebhookRejected`, because an empty secret would authenticate every caller. The config store reads the ring once per process, so a rotation needs a restart.
- Rotation: the sender may send two `v1` values. Every secret is checked against every value, with no short-circuit, so timing doesn't reveal which ring entry matched. Uppercase hex from a provider is accepted.
- The tolerance check exists because a valid captured body would otherwise stay replayable forever. The conditional writes in settlement only prevent a second settlement, not a late first one.
- The 200-character header cap matches the `Payment-Signature` `maxLength` in the API contract.
