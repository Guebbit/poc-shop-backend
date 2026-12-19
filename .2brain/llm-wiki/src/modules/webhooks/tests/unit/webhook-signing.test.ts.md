---
source: src/modules/webhooks/tests/unit/webhook-signing.test.ts
source_sha256: e640045b8ba1de981b5fcbd124df8c645f38b92298ddac083820b7496fa4286f
context_sha256: 8961deb802d91b14df42128c61c91da091883ecc1b36de66166f0ddb37d2570f
<<<<<<< HEAD
generated_at: 2026-12-14T15:01:58.884394+00:00
=======
generated_at: 2026-12-19T06:27:09.989776+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/unit/webhook-signing.test.ts

## Purpose
<<<<<<< HEAD
Unit tests for `signWebhookPayload`, checking it against the Standard Webhooks specification and not only against its own output. One test uses a vector copied verbatim from the spec reference implementation's `"sign function works"` test, so a match shows interoperability. The file also round-trips signatures through a test-only verifier and covers secret rotation.

## Key elements
- **Spec vector `describe`**: with a fixed id, timestamp `1614265330`, body `{"test": 2432232314}` and secret `whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw`, the `webhook-id`, `webhook-timestamp` and `webhook-signature` headers must equal the reference values. The signature is `v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=`.
  - The same signature results when the secret has no `whsec_` prefix.
  - A `Buffer` body gives the same signature as the equivalent string.
- **Round-trip `describe`** (`verifyWebhookSignatureForTest`):
  - It accepts a signature over the exact bytes that were signed.
  - It rejects a body that differs from the signed one, a tampered signature, and an `undefined` signature header.
  - It rejects timestamps 400s in the past or future when `toleranceSeconds` is 300.
  - It accepts a timestamp 400s old when `toleranceSeconds` is 3600.
- **Secret rotation `describe`**:
  - Signing with two secrets produces two space-separated `v1,...` entries in `webhook-signature`.
  - A verifier holding only the new secret accepts the header, and so does one holding only the old secret.
  - A payload signed only with the new secret fails verification against the old secret.

## Relationships
- Imports `signWebhookPayload` from `src/modules/webhooks/transport/webhook-signing.ts` (via the `@modules/webhooks/transport/webhook-signing` alias), the unit under test. It takes `{ id, timestamp, body, secrets }` and returns `{ headers }`.
- Imports `verifyWebhookSignatureForTest` from `src/modules/webhooks/tests/verify-signature.fixture.ts`, a test-side verifier. It takes `signatureHeader`, `secrets` and an optional `toleranceSeconds`, and returns a boolean.

## Notes
- Only the spec-vector tests use fixed timestamps. The round-trip and rotation tests use `Date.now()`, so they are time-dependent but stay well inside the tolerance.
- The test named "rejects an empty payload signed for a different one" signs `''` and verifies against different bytes. Its name says verification is over the raw body, not re-serialized JSON.
- Tolerance is exercised only through the fixture verifier's `toleranceSeconds` option. This file does not show the fixture's default tolerance.
=======
Unit tests for `signWebhookPayload`. They check that its output matches the Standard Webhooks spec's own published test vector, copied verbatim from the reference implementation's `"sign function works"` case. A match therefore shows interoperability, not just internal consistency. The tests also round-trip signatures through a test-only verifier and cover secret rotation.

## Key elements
- **Spec test vector suite** (`signWebhookPayload — against the spec published test vector`):
  - Signing the fixed id, timestamp `1614265330` and body `{"test": 2432232314}` with the `whsec_…` secret must give `webhook-signature` `v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=`. The `webhook-id` and `webhook-timestamp` headers are asserted too.
  - A secret without the `whsec_` prefix signs identically.
  - A `Buffer` body signs identically to the same bytes as a string.
- **Round-trip suite** (`verifyWebhookSignatureForTest — round-tripping signWebhookPayload`):
  - A signature verifies over the exact bytes that were signed.
  - Verification fails for a different body, for a tampered signature, and for a missing (`undefined`) header.
  - Timestamps 400s before or after now are rejected at `toleranceSeconds: 300`.
  - A 400s-old timestamp is accepted at `toleranceSeconds: 3600`.
- **Secret rotation suite**:
  - Signing with two secrets produces two space-separated `v1,…` entries in one header. Verifying with either secret alone succeeds.
  - A signature made only with the new secret fails verification against the old secret.

## Relationships
- Imports `signWebhookPayload` from `src/modules/webhooks/transport/webhook-signing.ts`, the code under test. The tests use its `{ id, timestamp, body, secrets }` input and the `headers` it returns (`webhook-id`, `webhook-timestamp`, `webhook-signature`).
- Imports `verifyWebhookSignatureForTest` from `src/modules/webhooks/tests/verify-signature.fixture.ts`. This helper takes `{ id, timestamp, body, signatureHeader, secrets, toleranceSeconds? }` and returns a boolean. It acts as the receiver side for the round-trip and rotation tests.

## Notes
- The spec-vector tests use a fixed timestamp. The round-trip and rotation tests use `Date.now()`, so the tolerance tests depend on the current clock.
- The test named "rejects an empty payload signed for a different one" signs `''` and verifies against `'not the same bytes'`. Its title says verification is over the raw body, not re-serialized JSON.
- The tests do not show the default tolerance used when `toleranceSeconds` is omitted.
>>>>>>> core
