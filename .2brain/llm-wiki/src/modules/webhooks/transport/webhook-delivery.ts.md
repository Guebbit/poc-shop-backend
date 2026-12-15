---
source: src/modules/webhooks/transport/webhook-delivery.ts
source_sha256: b1db303cc306c7f17a54ab84cf8c4622d36c57ef6dbc5401ae9af73e6b3d6ead
context_sha256: 3415362c738911715b2fb64060e4f4b024d476900aa50c1a9ab4badde2432204
generated_at: 2026-12-14T15:02:28.457893+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/transport/webhook-delivery.ts

## Purpose
Makes one outbound webhook delivery attempt: SSRF-check, sign, POST over HTTPS, and enforce a timeout. It is the single function a worker calls to turn a queued delivery into an HTTP request and a recordable outcome. `deliverWebhook` never rejects. Every failure resolves to a result with `success: false` and a readable `error`, so a worker can always write a delivery-log row.

## Key elements
- `deliverWebhook(attempt)`: the exported entry point, returning `Promise<WebhookDeliveryResult>`. It is built as a `.then`/`.catch` chain instead of `async`/`await`.
  - `JSON.stringify` and signing run inside the first `.then`, so a synchronous throw (e.g. a circular payload) becomes a rejection that the trailing `.catch` handles.
  - It POSTs `content-type: application/json`, `content-length`, and the signing headers.
  - It drains the response with `response.resume()` and uses only the status code.
  - A 2xx response is success. Any other status is a failure, and a 3xx gets a "redirects are never followed" message.
- `WebhookDeliveryAttempt`: the input, with `url`, `secrets` (a decrypted plaintext ring), `eventId`, `payload`, and an optional `timeoutMs`.
- `WebhookDeliveryResult`: the output, shaped for a delivery-log row. It has `success`, an optional `statusCode`, `durationMs`, and an optional `error`.
- `describeDeliveryError`: maps a rejection to a log line.
  - An `SsrfRefusedError` is logged with `logger.warn` (reason and detail), and the tenant sees only the fixed text `"This URL cannot receive webhooks."`.
  - An `AbortError` or `TimeoutError` becomes `"Delivery timed out"`.
  - Other `Error`s pass their message through. Anything else becomes `"Unknown delivery error"`.
- `errorName`: reads `.name` without `instanceof Error`.
- `elapsedMs`: whole milliseconds from `performance.now()`, so the duration is monotonic and never negative.
- `DEFAULT_TIMEOUT_MS`: 10,000 ms, a hard budget covering DNS resolution through the last response byte.

## Relationships
- `@infrastructure/adapters/pinned-https` (`pinnedHttpsRequest`): performs the actual POST, with the DNS-pinned connection and the abort `signal`.
- `@infrastructure/adapters/ssrf-guard` (`SsrfRefusedError`): the guard validates and pins the URL, and this file catches its refusal error. The same abort signal is also used by the guard's DNS resolver.
- `@infrastructure/adapters/logger` (`logger`): used to record SSRF refusals.
- `./webhook-signing` (`signWebhookPayload`): produces the signature headers from the event id, body, and secrets.
- `src/modules/webhooks/services/attempt.ts`: the neighbor on the worker side of the graph. The module docs say a worker calls `deliverWebhook` and writes the log row.
- `src/modules/webhooks/tests/fuzz/webhook-ssrf.fuzz.test.ts` and `scripts/docs/generate-role-matrix.ts` are graph neighbors. Nothing in this file shows how they interact with it.

## Notes
- The payload is serialized once, so the bytes signed are the bytes sent.
- A single `AbortSignal.timeout` covers the whole attempt, including DNS. The two phases name the error differently: `AbortError` for the POST and `TimeoutError` for DNS.
- `errorName` exists because under Jest's VM sandboxing the `DOMException` fails `instanceof Error` (a cross-realm mismatch).
- Redirects are never followed. A 3xx is a failed delivery.
- Only `https:` URLs are accepted, because `ssrf-guard.ts` refuses everything else, the demo host included.
- Tenants never see SSRF refusal reasons or resolved addresses. Network error messages stay detailed.
