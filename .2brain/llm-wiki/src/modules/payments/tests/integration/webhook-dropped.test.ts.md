---
source: src/modules/payments/tests/integration/webhook-dropped.test.ts
source_sha256: 3e5ebf739bf9b2dfcf3d1f39cfaed2ebae6349d02598807134eaa012c382e696
context_sha256: ff3bd2e9a224ed5defbd7c6349f5643503b7641dee19eff4a245a334c34d3131
generated_at: 2026-12-14T13:46:57.357193+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/webhook-dropped.test.ts

## Purpose
Integration test for the `payment_webhook_dropped_total` metric. It checks that a correctly signed webhook delivery the app cannot parse is counted as dropped (`reason="unreadable"`), and that a delivery with a bad signature is not counted, because bad signatures have their own alert.

## Key elements
- `setupTestDb()` is called at module level to prepare the test database.
- `dropped()` reads `paymentWebhookDroppedTotal` and returns the value of the series labelled `reason === 'unreadable'`, or `0` if that series is absent.
- `deliver(body, signature)` POSTs the raw body to `/payments/webhook/fake` with `Content-Type: application/json` and the signature header `WEBHOOK_SIGNATURE_HEADER`.
- Test "counts a body that fails the event schema":
  - It sends a correctly signed body whose `providerRef` is the object `{ $ne: null }`.
  - It expects HTTP 400 and the counter to rise by exactly 1.
- Test "leaves a bad signature to its own alert":
  - It sends `{}` signed over a different payload (`'something else'`).
  - It expects HTTP 400 and the counter to stay unchanged.

## Relationships
- `src/modules/payments/metrics.ts`: provides `paymentWebhookDroppedTotal`, the counter under test.
- `src/modules/payments/providers/index.ts`: provides `signWebhookPayload`, which builds valid or deliberately mismatched signatures, and `WEBHOOK_SIGNATURE_HEADER`, the header name.
- `src/modules/payments/providers/webhook-signature.ts`: has no direct import here. It probably implements the signing and verification behind the provider exports.
- `tests/support/api.ts` and `tests/support/http.ts`: the test imports `api` from `@tests/http` to issue requests. It does not import `api.ts` directly, so how the two relate is not visible here.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb`, imported via `@tests/setup-test-db`.

## Notes
- Each test reads the counter before and after the request and compares the difference. The counter is never reset, so the tests do not depend on its absolute value.
- Both cases expect a 400 response, so the status alone does not tell them apart. Only the metric delta does.
- The `providerRef: { $ne: null }` payload looks like a NoSQL-style operator-injection input. The file does not say so, but the test shows that such a body is rejected by the event schema and counted as unreadable.
