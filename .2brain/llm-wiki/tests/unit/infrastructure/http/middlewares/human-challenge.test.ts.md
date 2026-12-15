---
source: tests/unit/infrastructure/http/middlewares/human-challenge.test.ts
source_sha256: 8c2f3d08caf172f74389d8a942d261e378658103bfcfa0d0cebca09883d3fc23
context_sha256: 546659ff55c424293fd6458a69df5dc1c794ab8636be417401c5e69d1a019f33
generated_at: 2026-12-14T16:20:55.328346+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/human-challenge.test.ts

## Purpose
Unit tests for `humanChallengeGate`, the middleware that `signup`, `reset` and `contact` mount as "rung 3" of the anti-bot defences. Provider selection is tested elsewhere (`tests/unit/infrastructure/adapters/antibot-providers/index.test.ts`). This suite covers the HTTP behaviour around it: which header is read, what a refusal returns, and that the gate does nothing when no provider is configured.

## Key elements
- **`afterEach`**: clears `NODE_ANTIBOT_TURNSTILE_SECRET` and calls `jest.restoreAllMocks()` so the selected provider and `fetch` spies don't leak into other suites.
- **`makeRequest(token?)`**: builds a stub Express `Request` (`POST /contact`, ip `203.0.113.10`) whose `header()` returns the token only for `antibot-challenge-token`.
- **`describe('humanChallengeGate')`** cases:
  - **Off by default**: with `NODE_ANTIBOT_PROVIDER` unset, `next()` is called once and `header` is never invoked.
  - **No token**: with `turnstile` selected and no token, the gate responds `403` and does not call `next()`.
  - **Valid token**: `fetch` is mocked to return `{ success: true }`, so `next()` is called.
  - **Redirects and size**: the Cloudflare request is made with `redirect: 'error'`. A response body over 1 MiB (1,048,577 bytes) is refused with `403`, even though its JSON says `success: true`.
  - **`it.each` refusals**: a body with `success: false`, or a 503 response whose body says `success: true`, both give `403`.
  - **Provider throws**: if `fetch` rejects (`network down`), the gate refuses with `403`.

## Relationships
- **`src/infrastructure/http/middlewares/human-challenge.ts`**: the module under test. `humanChallengeGate(req, res, next)` is called directly.
- **`tests/support/environment.ts`**: `setEnvironment` sets `NODE_ANTIBOT_PROVIDER` and `NODE_ANTIBOT_TURNSTILE_SECRET` per case.
- **`tests/support/express.ts`**: `makeResponseStub` provides the response whose `status` is asserted.
- **`tests/support/stub.ts`**: `asStub<Request>` casts partial request objects to `Request`.

## Notes
- The tests use no fake timers. Async cases wait with `await new Promise(process.nextTick)`, or with a 50 ms `setTimeout` when the response body must be read, so the gate's un-awaited promise chain can settle.
- Every failure path (missing token, `success: false`, non-200, oversized body, thrown error) must end in `403`, never `next()`.
- `globalThis.fetch` is spied on, so no real network call is made.
