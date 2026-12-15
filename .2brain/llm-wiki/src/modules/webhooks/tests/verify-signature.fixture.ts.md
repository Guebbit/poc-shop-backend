---
source: src/modules/webhooks/tests/verify-signature.fixture.ts
source_sha256: 871e457c24640713f0cf9a881a0e4e4f13072bf3d32f24245084b0aae187f4ae
context_sha256: c209a65dc86faa694eac885a8a2f5e0b3890389ffbb9e7f7d9512d38e26c0b81
generated_at: 2026-12-15T06:35:19.542521+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/verify-signature.fixture.ts

## Purpose
A test-only verifier for Standard Webhooks-signed deliveries. It is shared by the sign/verify round-trip unit test and the integration test that checks a real signed request. It is deliberately written independently of `src/modules/webhooks/transport/webhook-signing.ts`'s `signWebhookPayload` and doesn't share that file's private helpers. That way a passing round trip shows interop with the spec, not just that one function reverses itself. It isn't part of the production surface, since this codebase only sends webhooks and never verifies them.

## Key elements
- `verifyWebhookSignatureForTest(input)` is the only export. It returns `true` only if the timestamp is within tolerance and at least one secret's computed signature matches at least one entry in the header. It returns `false` immediately when `signatureHeader` is missing or empty.
- `VerifyWebhookSignatureInput` is the input shape:
  - `id`: the `webhook-id` header value.
  - `timestamp`: a `Date` or unix seconds.
  - `body`: the raw body, as a string or `Buffer`.
  - `signatureHeader`: the raw `webhook-signature` value, which may be `undefined`.
  - `secrets`: a ring of accepted secrets.
  - `toleranceSeconds`: optional.
- `DEFAULT_TOLERANCE_SECONDS` is 300 (5 minutes), matching `webhook-signing.ts`.
- `SECRET_PREFIX` is `whsec_`.
- Internal helpers (not exported):
  - `toUnixSeconds` converts a `Date` or number to unix seconds.
  - `decodeSecret` strips an optional `whsec_` prefix and base64-decodes the rest into HMAC key bytes.
  - `computeV1Signature` computes `v1,<base64>`, an HMAC-SHA256 over `${id}.${timestampSeconds}.` followed by the body.
  - `signatureEntryMatches` does a constant-time comparison of one header entry against the expected signature.

## Relationships
- `src/modules/webhooks/tests/unit/webhook-signing.test.ts` and `src/modules/webhooks/tests/integration/delivery.test.ts` are the two consumers named in the module docblock. The unit test uses it for the sign/verify round trip, and the integration test uses it on a real signed request.
- `src/infrastructure/config/fields.ts`, `src/modules/account/tests/unit/two-factor.test.ts` and `tests/support/webhook-receiver.ts` are graph neighbors. This file's content shows no direct interaction with them.

## Notes
- `src/modules/webhooks/transport/webhook-signing.ts` is the production signer that this file independently mirrors. It is not imported.
- `timingSafeEqual` throws on buffers of unequal length. `signatureEntryMatches` therefore checks length first and returns `false` on a mismatch.
- Entries that don't start with `v1,` are ignored.
- The header is split on single spaces. Any secret can match any entry, so a delivery signed under either the old or new secret verifies during a rotation.
- The replay window is checked as `|now − timestamp| > tolerance`, so timestamps too far in the future are rejected as well as stale ones.
- `body` must be the raw bytes or string as received. Re-serialized objects would change the signature.
