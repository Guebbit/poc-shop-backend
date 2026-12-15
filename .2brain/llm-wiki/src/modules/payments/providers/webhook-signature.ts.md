---
source: src/modules/payments/providers/webhook-signature.ts
source_sha256: 063137febfe70cffd81ad1fd62fdf94acd3916cac8fd86283d7bab497218a73e
context_sha256: 4cb408ba8115ab059b10b0a4d1cfba1badbeebadcae3639342278572654f4b6b
generated_at: 2026-12-15T06:26:29.309241+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/providers/webhook-signature.ts

## Purpose
Defines the signature scheme shared by all PSP webhooks. The signature is an HMAC-SHA256 over `<timestamp>.<raw body>`, sent in one header. It is compared in constant time, and a delivery whose timestamp is too old is refused. The file holds both halves, signing and verifying, because providers verify while the demo and the tests sign. It also serves as the reference for what a real provider's own verifier (e.g. `stripe.webhooks.constructEvent`) has to do.

## Key elements
- `WEBHOOK_SIGNATURE_HEADER` is the lower-case header name, `payment-signature`.
- `WebhookRejected` is an `Error` subclass for deliveries the app refuses to act on. It is answered with 400, never 500.
  - Its `signatureFailure` flag (default `false`) marks failures where the signature did not verify. Every throw in this file sets it to `true`.
  - Providers' `parseWebhook` also throws it, for unparseable bodies and events with no id.
- `signWebhookPayload(rawBody, timestamp?)` builds a header of the form `t=<ts>,v1=<hex>`. It signs with the first secret in the ring. The timestamp defaults to now, in unix seconds.
- `verifyWebhookSignature(rawBody, header)` returns nothing and throws `WebhookRejected` on failure. Its steps are:
  1. Reject a header longer than 200 characters before doing any parsing.
  2. Parse the comma-separated `key=value` pairs, then read `t` and every `v1` value, keeping at most 4.
  3. Reject a header with a non-finite timestamp, no `v1` value, or an empty `v1` value.
  4. Reject a timestamp more than 300 seconds from now, in either direction.
  5. Compute one digest per secret in the ring and compare it to every provided value using `constantTimeEqual`. Each provided value is lower-cased first.
- Internal helpers:
  - `secrets()` returns the non-empty ring from `paymentWebhookSecrets()`. It throws if the ring is empty.
  - `digest()` computes the hex HMAC.
  - `TOLERANCE_SECONDS`, `MAX_HEADER_LENGTH` and `MAX_SIGNATURES` are the limits above.

## Relationships
- `src/modules/payments/config.ts` supplies `paymentWebhookSecrets()`, the secret ring used for both signing and verifying.
- `src/infrastructure/security/constant-time.ts` supplies `constantTimeEqual`, used for every comparison.
- `src/modules/payments/controllers/post-payment-webhook.ts` is the webhook route. Per the comments, it answers `WebhookRejected` with 400 and logs the rejection message as the headline.
- Providers call `verifyWebhookSignature` and throw `WebhookRejected` from `parseWebhook`. The fake provider and its tests (`scenarios/support/doubles/payments/fake.ts`, `src/modules/payments/tests/unit/providers.test.ts`, `tests/unit/scenarios/payments-fake.test.ts`) are among the neighbors.
- The webhook and payment tests use `signWebhookPayload` to build deliveries that verify. These include the security, rate-limit, dropped, service, contract and concurrency tests, and `tests/support/webhook-receiver.ts`.
- `src/infrastructure/config/fields.ts` is a graph neighbor, but this file shows no direct use of it.

## Notes
- The ring may hold several secrets. The first one signs, and all of them are tried when verifying.
  - The config store reads the ring once per process, so a rotation needs a restart.
  - A rotating provider may send two `v1` values, and either may match.
- An empty ring throws a plain `Error` (`NODE_PAYMENT_WEBHOOK_SECRET is not set`), not a `WebhookRejected`. It is a configuration fault, and an empty secret would authenticate every caller.
- Verification uses the raw bytes as received, never a re-serialised body.
- Every secret and value pairing is compared without short-circuiting, so timing does not reveal which ring entry matched. The body is hashed once per secret, not once per provided value.
- The timestamp check blocks late replays of a captured valid body. The settlement writes only stop a second settlement, not a late first one.
- The header length cap matches `maxLength` for `Payment-Signature` in the contract. The cap is applied before any splitting or hashing, so the work done cannot be inflated by header size.
- Uppercase hex from a provider is accepted, because the compare lower-cases the provided value and `.digest('hex')` always produces lower-case.
