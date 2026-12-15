---
source: src/modules/webhooks/tests/verify-signature.fixture.ts
generated_at: 2026-12-14T15:02:11.659705+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/verify-signature.fixture.ts

## Purpose
A test-only verifier for Standard Webhooks-signed deliveries. It is deliberately written independently of `signWebhookPayload` in `src/modules/webhooks/transport/webhook-signing.ts` and shares none of its private helpers. That way a passing sign/verify round trip shows interop with the spec, not just that one function reverses itself. It is not part of the production module, because this codebase only sends webhooks and never verifies incoming ones.

## Key elements
- `verifyWebhookSignatureForTest(input)` is the only export. It returns `true` only if the timestamp is within tolerance and at least one secret's computed signature matches at least one entry in the header.
  - It returns `false` immediately if `signatureHeader` is missing or empty.
  - The timestamp window is `|now − timestamp| ≤ toleranceSeconds`.
  - Every secret in the ring is tried against every space-separated header entry, so deliveries signed under an old or new secret during a rotation both verify.
- `VerifyWebhookSignatureInput` is the input interface, with these fields:
  - `id`: the `webhook-id` header value.
  - `timestamp`: a `Date` or unix seconds.
  - `body`: the raw `string | Buffer`.
  - `signatureHeader`: the raw `webhook-signature` value.
  - `secrets`: the accepted secret ring.
  - `toleranceSeconds`: optional.
- `DEFAULT_TOLERANCE_SECONDS` is 300 (5 minutes). It matches the production signer's default.
- Private helpers:
  - `toUnixSeconds` converts a `Date` or number to unix seconds.
  - `decodeSecret` strips an optional `whsec_` prefix and base64-decodes the rest into HMAC key bytes.
  - `computeV1Signature` computes `v1,<base64>`, an HMAC-SHA256 over `${id}.${timestampSeconds}.${body}`.
  - `signatureEntryMatches` compares one header entry to the expected signature using `timingSafeEqual`.

## Relationships
- Its module docblock says it is shared by `src/modules/webhooks/tests/unit/webhook-signing.test.ts` (the sign/verify round trip) and `src/modules/webhooks/tests/integration/delivery.test.ts` (a real signed request).
- It deliberately does not import from the production signer, `src/modules/webhooks/transport/webhook-signing.ts`.
- The other neighbors (`src/infrastructure/config/fields.ts`, `src/modules/account/tests/unit/two-factor.test.ts`, `tests/support/webhook-receiver.ts`) have no visible interaction in this file's content.

## Notes
- Entries not starting with `v1,` are ignored.
- Entries whose decoded length differs from the expected signature's are treated as a non-match. `timingSafeEqual` throws on unequal-length buffers, so the length is checked first.
- Pass the body exactly as received, not a re-serialized object.
- The check uses the current clock (`Date.now()`), so tests with old timestamps need to account for the tolerance window.
