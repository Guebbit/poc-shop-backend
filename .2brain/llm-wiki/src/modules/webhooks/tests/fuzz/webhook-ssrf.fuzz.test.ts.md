---
source: src/modules/webhooks/tests/fuzz/webhook-ssrf.fuzz.test.ts
source_sha256: 5b9f4c14687205c5d64c8bb24346c516bf110e3e349eb509b264692b47d8733d
context_sha256: aa2cc84568efdc2bcfe8abf1ac5fd79c2cab38a2ea274ffee3c5e43eaeabd7b2
generated_at: 2026-12-14T14:58:45.027320+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/fuzz/webhook-ssrf.fuzz.test.ts

## Purpose
Jest suite covering the SSRF-adjacent behaviour specific to `deliverWebhook`: the shared timeout budget, refusal to follow redirects, the https-only handling of exempted demo hosts, port restriction, and monotonic duration measurement. The generic hostile-URL table for the guard itself lives in `tests/fuzz/ssrf-guard.fuzz.test.ts`, because the guard is infrastructure and deleting `webhooks` must not delete its only tests.

## Key elements
- **Module mocks**: `node:dns/promises` (`resolve4`/`resolve6` as `jest.fn()`) and `node:https` (`request`) are mocked, so tests never use real DNS or real sockets.
- **`mockDns(v4, v6?)`**: configures resolver results. Each argument is an address array or an `Error`, which becomes a rejection. `v6` defaults to `ENODATA`.
- **`beforeEach`**: resets the DNS mocks before every test.
- **Timeout test**: with resolvers that never settle and `timeoutMs: 50`, delivery fails with a "timed out" error and `httpsRequest` is never called. This shows DNS resolution and the POST share one budget.
- **Redirect test**: a fake 302 response (an `EventEmitter` standing in for `IncomingMessage`) leads to exactly one request. The result has `success: false`, `statusCode: 302` and an error matching `/redirect/i`.
- **Exempt demo host tests**: `registerSsrfExemptOrigin` registers `https://127.0.0.1:8443` and `http://127.0.0.1:8080`, and `clearSsrfExemptOrigins` runs in `afterEach`.
  - The https URL delivers successfully through `node:https`.
  - The http URL fails with `'This URL cannot receive webhooks.'` and opens no connection.
- **Port test** (`it.each([22, 5432, 6379])`): a non-443 port on a public-resolving host fails without calling `httpsRequest`.
- **Clock test**: `Date.now` is spied on and steps back an hour per read. `durationMs` must still be a non-negative integer, so the duration is not taken from the wall clock. `jest.restoreAllMocks()` runs in `afterEach`.

## Relationships
- **`src/modules/webhooks/transport/webhook-delivery.ts`**: the system under test, through `deliverWebhook`. The tests check its `success`, `error`, `statusCode` and `durationMs` result fields.
- **`src/infrastructure/adapters/ssrf-exemptions.ts`**: supplies `registerSsrfExemptOrigin` and `clearSsrfExemptOrigins`. They set up and tear down the origin exemptions, which stand in for what the development doubles register for the demo sink.

## Notes
- The redirect and exempt-host success tests use a hand-built `EventEmitter` response and request double. The ESLint `unicorn/prefer-event-target` rule is disabled for these, since Node's HTTP API is EventEmitter-based.
- `httpsRequest` is not reset in the top-level `beforeEach`. Some tests call `mockClear()` themselves, and the timeout test relies on no prior call being recorded.
- The cases are fixed examples (plus a small `it.each`), not generated inputs.
