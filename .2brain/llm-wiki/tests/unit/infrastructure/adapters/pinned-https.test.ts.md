---
source: tests/unit/infrastructure/adapters/pinned-https.test.ts
source_sha256: 0cc106b35e18c2a5d7dbd49757a9c4b4f79a36f8b2729a3312c45acbe478f13e
context_sha256: d01faeb53e32ebee776b40cd610289c98271f793ac542839966be1ef295ed11e
generated_at: 2026-12-14T16:17:09.452412+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/pinned-https.test.ts

## Purpose
Unit tests for `pinnedHttpsRequest`. They check the options it builds for `node:https` and the order it works in: run the SSRF guard first, then send a request to the original host using the guard's pinned `lookup`. `node:https` and the guard are mocked, so no socket is opened.

## Key elements
- **Module mocks**: `node:https` is replaced with `{ request: jest.fn() }`. `ssrf-guard` is mocked so that `resolveSafeOutboundTarget` is a `jest.fn()` and every other export (such as `SsrfRefusedError`) stays real, via `requireActual`.
- **`pinnedLookup`**: a `jest.fn()` returned by the mocked guard as `lookup`. The tests identify it by identity in the request options.
- **`response`**: a stubbed `IncomingMessage` with `statusCode: 204`, built with `asStub`.
- **`outgoing`**: a `PassThrough` with a mocked `end`, used as the fake request object. `beforeEach` makes `end` invoke the `onResponse` callback with `response`, to imitate a server answering once the request ends.
- **`beforeEach`/`afterEach`**: the guard mock resolves `{ hostname: 'hooks.example.test', resolvedAddress: '203.0.113.9', lookup: pinnedLookup }`. `afterEach` calls `jest.clearAllMocks()`.
- **Test cases**:
  - The guard is called with the URL and signal. `httpsRequest` receives the original hostname, port `443` by default, path plus query, method, headers, the pinned lookup and the signal.
  - An explicit port in the URL (`:8443`) is used.
  - Headers are passed through, and the body is written via `end(body)`.
  - The promise resolves with the response object itself, unread.
  - A request `error` event (`ECONNRESET`) rejects the promise.
  - If the guard rejects with `SsrfRefusedError`, the promise rejects with it and `httpsRequest` is never called.

## Relationships
- `src/infrastructure/adapters/pinned-https.ts`: the unit under test, `pinnedHttpsRequest`.
- `src/infrastructure/adapters/ssrf-guard.ts`: `resolveSafeOutboundTarget` is mocked to control the resolved target and the pinned lookup. `SsrfRefusedError` is the real class, used for the refusal case.
- `tests/support/stub.ts`: supplies `asStub`, which casts partial objects to `IncomingMessage` and to the return type of `httpsRequest`.

## Notes
- The hostname in the request options is the original host (`hooks.example.test`), not the resolved IP. The pinning is done through `lookup`, not by rewriting the host.
- The error test replaces the `httpsRequest` implementation with a request whose `end` emits an `error` event.
