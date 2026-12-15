---
source: src/modules/webhooks/tests/unit/webhook-signing.test.ts
source_sha256: e640045b8ba1de981b5fcbd124df8c645f38b92298ddac083820b7496fa4286f
context_sha256: 8961deb802d91b14df42128c61c91da091883ecc1b36de66166f0ddb37d2570f
generated_at: 2026-12-14T15:01:58.884394+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/unit/webhook-signing.test.ts

## Purpose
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
