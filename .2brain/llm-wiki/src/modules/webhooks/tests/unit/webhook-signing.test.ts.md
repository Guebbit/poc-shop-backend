---
source: src/modules/webhooks/tests/unit/webhook-signing.test.ts
source_sha256: e640045b8ba1de981b5fcbd124df8c645f38b92298ddac083820b7496fa4286f
context_sha256: 8961deb802d91b14df42128c61c91da091883ecc1b36de66166f0ddb37d2570f
generated_at: 2026-12-19T12:27:56.075882+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/unit/webhook-signing.test.ts

## Purpose
Unit tests for `signWebhookPayload`, checking it against the Standard Webhooks specification and not only against its own output. The first test uses a vector copied from the spec reference implementation's `"sign function works"` test, so a byte-for-byte match shows interoperability. The rest of the file covers round-trip verification, timestamp tolerance, and secret rotation.

## Key elements
- **`signWebhookPayload — against the spec published test vector`**
  - Signs a fixed id, timestamp (`1614265330`), body and `whsec_` secret. It expects the headers `webhook-id`, `webhook-timestamp` and `webhook-signature` (`v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=`) to match exactly.
  - A secret without the `whsec_` prefix produces the same signature.
  - A `Buffer` body produces the same signature as the equivalent string.
- **`verifyWebhookSignatureForTest — round-tripping signWebhookPayload`**
  - The verifier accepts a signature produced by the signer over the same bytes.
  - It rejects a different body (the test signs an empty body and verifies a different one), a tampered signature, and a missing (`undefined`) signature header.
  - It rejects timestamps 400s in the past or future with `toleranceSeconds: 300`.
  - It accepts a 400s-old timestamp with `toleranceSeconds: 3600`.
- **`a secret ring rotation`**
  - Signing with two secrets yields two space-separated `v1,...` entries in `webhook-signature`.
  - Verifying with only the old secret succeeds, and so does verifying with only the new one.
  - A payload signed only with the new secret fails verification against the old secret.

## Relationships
- Imports `signWebhookPayload` from `src/modules/webhooks/transport/webhook-signing.ts`, which is the code under test. The tests use its `{ headers }` result and its `id`, `timestamp`, `body` and `secrets` inputs.
- Imports `verifyWebhookSignatureForTest` from `src/modules/webhooks/tests/verify-signature.fixture.ts`. This is a test-side verifier that takes `id`, `timestamp`, `body`, `signatureHeader`, `secrets` and an optional `toleranceSeconds`, and returns a boolean. It lets the signer be checked against an independent verification path.

## Notes
- Only the first describe block uses the fixed spec vector. The round-trip and rotation tests use `Math.floor(Date.now() / 1000)` as the timestamp, so they depend on the current clock.
- The tolerance tests use ±400s offsets, which fall outside the 300s window and inside the 3600s window.
- The test named "rejects an empty payload signed for a different one" is meant to show that verification runs over the raw body bytes, not re-serialized JSON.
- The second secret in the rotation tests (`whsec_c2NyYXRj...`) is a different key from the spec-vector secret.
