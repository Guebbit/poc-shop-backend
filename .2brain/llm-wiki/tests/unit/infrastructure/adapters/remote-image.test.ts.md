---
source: tests/unit/infrastructure/adapters/remote-image.test.ts
source_sha256: ce34db3ff136611a4b3d66135cc0114632a682b2bd4f021198a2aa375cfda7c8
context_sha256: 2c2c8e36759758d55c2b44ad2da09b73a7b11793624becced9341d09cb72eaa8
generated_at: 2026-12-14T16:17:57.566809+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/remote-image.test.ts

## Purpose
Unit tests for `rehostRemoteImage`, which downloads a remote picture (e.g. an avatar) and re-hosts it locally. The tests cover the download-then-digest wiring without a real socket or image pipeline. The header comment describes the function as "best-effort" (failures never fail a signup). The assertions here, though, expect refusals and failures to reject, so the file's behavior and its header comment do not fully line up.

## Key elements
- **Module mocks**
  - `node:https` is replaced with `{ request: jest.fn() }`.
  - `resolveSafeOutboundTarget` is mocked, while the rest of `ssrf-guard` stays real.
  - `digestQuarantinedImage` and `imageStore` (`quarantine`, `removeQuarantined`) are mocked.
- **`staging`**: a temp directory made with `mkdtempSync`. It is set as `NODE_UPLOAD_STAGING_PATH` and removed in `afterAll`.
- **`STORED`**: the fake digest result, `{ imageUrl, thumbnailUrl }`.
- **`serveResponse(statusCode, chunks)`**: makes the mocked `https.request` answer with a `PassThrough`-backed fake `IncomingMessage` carrying the given status and body chunks. The response is delivered when the request's `end()` is called.
- **`beforeEach` / `afterEach`**: set the default happy-path mocks (a guard target of `203.0.113.9`, quarantine key `quarantine-key.img`, digest returning `STORED`) and call `jest.clearAllMocks()` after each test.

Test cases for `rehostRemoteImage`:
- An absent url resolves to `undefined`.
- Several bad urls (plaintext `http`, embedded credentials, loopback literal, private literal, non-url) reject with `SsrfRefusedError`. These cases swap in the real `resolveSafeOutboundTarget`.
- The happy path:
  - It resolves to `STORED`.
  - `https.request` is called with the guard's hostname, port 443, the url's path and query, and method `GET`.
  - The image is quarantined once.
  - `digestQuarantinedImage` is called with `('quarantine-key.img', 'quarantine-key')`.
  - `removeQuarantined` is then called.
- A non-200 response (302) rejects with `Remote image answered 302.`, and no digest runs.
- A body over 5 MiB rejects with `/longer than/`, and nothing is quarantined.
- A digest failure rejects with the digest error, and the quarantined copy is still removed.

## Relationships
- `src/infrastructure/adapters/remote-image.ts`: the unit under test (`rehostRemoteImage`).
- `src/infrastructure/adapters/ssrf-guard.ts`: `resolveSafeOutboundTarget` is mocked for most tests and the real one is used for the refusal cases. `SsrfRefusedError` is the expected rejection type.
- `src/infrastructure/adapters/image.worker.ts`: `digestQuarantinedImage` is mocked.
- `src/infrastructure/adapters/image-store.ts`: the `imageStore` export is mocked, with `quarantine` and `removeQuarantined` as jest functions.
- `tests/support/stub.ts`: `asStub` casts the fake response and request objects.
- `tests/support/environment.ts`: `setEnvironment` sets and clears `NODE_UPLOAD_STAGING_PATH`.

## Notes
- The `asStub` import uses a relative path (`../../../support/stub`), while `setEnvironment` uses the `@tests/environment` alias.
- The fake response is a real stream, so `destroy(error)` behaves as it does on a real `IncomingMessage`.
- The size-cap test sends a single buffer of 5 MiB + 1 byte.
