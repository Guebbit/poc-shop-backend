---
source: tests/integration/app-without-modules.test.ts
source_sha256: 00a297eee4c057c478037b615e7841cbec22d5311c39b9a6ccd2bdc1d62d72af
context_sha256: 70ca8c9ab23c785f34f4a15e900802abe1bc40aa55e0b776a24eaeab9c3ee715
generated_at: 2026-12-14T15:33:39.158233+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/app-without-modules.test.ts

## Purpose
Integration test proving the app boots and serves on its own with an empty module registry: only the kernel, infrastructure and app tier. It checks that the probes, `GET /config` and the guest path work, and that every module-owned path returns a plain 404 (not a crash or a 405). The registry (`src/modules`) is mocked rather than modules deleted, so the same file runs unchanged in a full build and in a build with every module removed.

## Key elements
- `jest.mock('../../src/modules', ...)`: replaces the registry with `enabledModules: []`, an empty `servedModuleNames` set and `enabledModuleDirectories: () => []`.
- `setupTestDb()`: provides the in-memory database that `/readyz` needs for its live-connection check.
- `const { app } = createApp()`: the app, built once with the empty registry.
- `Verb` type: a local union of HTTP verbs. It is deliberately not imported from a module sweep, because that file reaches modules.
- `pathOf(pattern)`: turns a contract route's regex matcher into a concrete request path, with each `([^/]+)` capture becoming `x`.
- `describe('an app with no module')`: calls `markServerListening()` in `beforeAll`, then tests:
  - `/livez` and `/readyz` return 200.
  - `GET /` returns `{ status: 'ok' }` with an `x-request-id` header.
  - `GET /config` returns only `supportEmail` and sends `Cache-Control: public, max-age=60`.
  - `/config` still returns 200 when the request carries a bogus bearer and cookie.
  - Every `OPERATION_ROUTES` entry with a non-null `module` returns 404, using the first declared method.
  - An unknown path returns a `problem+json` 404.
- `describe('the kernel's session port with no resolver installed')`: checks that:
  - `resolveBearer`, `resolveCookie` and `watchCookie` resolve to `{ miss: 'malformed' }` instead of throwing.
  - `cookieAuthenticatesRequests()` is `false`.
  - `clearDeadSessionCookie` never calls `clearCookie` on the response.

## Relationships
- `src/app.ts`: provides `createApp()`, the system under test.
- `src/infrastructure/runtime/readiness.ts`: `markServerListening()` flips readiness so `/readyz` can return 200.
- `src/kernel/authentication.ts`: the session-port functions (`resolveBearer`, `resolveCookie`, `watchCookie`, `clearDeadSessionCookie`, `cookieAuthenticatesRequests`) are called directly to verify their behavior with no resolver installed.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb()`.
- `tests/support/stub.ts`: supplies `asStub`, used to fake an Express `Response` with a `clearCookie` mock.
- `@api/operation-routes` (`OPERATION_ROUTES`): the contract route list used to derive the module paths to probe.

## Notes
- The test must not import anything that reaches modules, or it would break in a module-less build. This is why `Verb` is local.
- Module paths are requested in parallel with `Promise.all`. The assertion is that the list of non-404 results is empty, so any failure shows the offending paths.
- See `docs/understand/modules.md#adding-and-removing-a-domain`.
