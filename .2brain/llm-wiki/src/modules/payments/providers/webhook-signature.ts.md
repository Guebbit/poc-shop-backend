---
source: src/modules/payments/providers/webhook-signature.ts
source_sha256: 063137febfe70cffd81ad1fd62fdf94acd3916cac8fd86283d7bab497218a73e
context_sha256: 3bba54a0d04882af40bbd461a3180168dd8ac900674db7c45fed51e22b2c4eda
generated_at: 2026-12-19T11:55:50.423545+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/providers/webhook-signature.ts

## Purpose
Defines the signature scheme shared by all PSP webhooks: an HMAC-SHA256 over `<timestamp>.<raw body>`, carried in one header, compared in constant time, and rejected when the timestamp is too old. It has both halves (sign and verify) because providers verify while the demo and tests sign. A real provider's own verifier (e.g. `stripe.webhooks.constructEvent`) can replace the verify half, and this file stays the reference for what that verifier must do.

## Key elements
- `WEBHOOK_SIGNATURE_HEADER` — the header name, `payment-signature`, lower-case because Node normalises incoming header names.
- `WebhookRejected` — an `Error` subclass for deliveries the app refuses to act on. It has a `signatureFailure` flag (default `false`) that separates a forged or unverifiable signature from a provider's own malformed event. The comments say it maps to a 400, never a 500. It is also thrown elsewhere, by a provider's `parseWebhook`, for unparseable bodies or events with no id.
- `signWebhookPayload(rawBody, timestamp?)` — returns `t=<timestamp>,v1=<hex hmac>`. It signs with the first secret in the ring, and the timestamp defaults to now (unix seconds).
- `verifyWebhookSignature(rawBody, header)` — returns nothing and throws `WebhookRejected` (with `signatureFailure = true`) on any failure. Its checks, in order:
  1. Reject headers longer than 200 characters before any splitting or HMAC.
  2. Parse the comma-separated `key=value` pairs.
  3. Require a finite `t` and at least one non-empty `v1`.
  4. Read at most 4 `v1` values.
  5. Reject timestamps more than 300 seconds from now, in either direction.
  6. Compare against every secret and every provided value.
- Private `secrets()` — reads `paymentWebhookSecrets()`, drops empty entries, and throws a plain `Error` if the ring is empty.
- Private `digest()` — the hex HMAC-SHA256 of `<timestamp>.` followed by the raw body bytes.

## Relationships
- Imports `constantTimeEqual` from `src/infrastructure/security/constant-time.ts` for the signature comparison.
- Imports `paymentWebhookSecrets` from `src/modules/payments/config.ts` to get the signing ring.
- Used by the payment providers (`src/modules/payments/providers/index.ts`) for verification, and by `src/modules/payments/controllers/post-payment-webhook.ts`, which handles `WebhookRejected`. The header comments say so, and the neighbor list links these files.
- The test doubles and support code (`scenarios/support/doubles/payments/fake.ts`, `tests/support/webhook-receiver.ts`) and the payments unit, integration, contract and concurrency tests are neighbors. The source says the demo and tests use `signWebhookPayload` to build deliveries that verify.

## Notes
- Verification must run on the raw bytes as received, never a re-serialised object.
- Secret rotation works two ways. The ring may hold several secrets, and the header may carry several `v1` values, so either side can be the old or new key. The first ring entry signs. The config store reads the ring once per process, so a rotation needs a restart.
- Every secret and value pairing is compared without short-circuiting, so timing does not reveal which one matched. The body is hashed once per secret, not once per value.
- Provided signatures are lower-cased before comparison, because the expected digest is always lower-case hex. Uppercase hex from a provider is therefore accepted.
- The timestamp tolerance exists because a captured body would otherwise stay valid forever. Conditional writes in settlement only stop a second settlement, not a late first one.
- A missing secret throws a plain `Error` rather than `WebhookRejected`. The code's reason is that verifying against an empty secret would authenticate every caller.
- The 200-character header cap matches the `Payment-Signature` `maxLength` in the API contract.
