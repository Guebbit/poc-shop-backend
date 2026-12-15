---
source: tests/integration/raw-body.test.ts
source_sha256: 297ebf21639d89fb518b3420f1c11117533283d0f5895d40b2d4454f1f5a0d57
context_sha256: 9af0a0cedeec62c5de3a6f5d8f1de291d861c1d089109270d0980db531eb75b9
generated_at: 2026-12-14T15:47:11.858708+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/raw-body.test.ts

## Purpose
Integration test for `AppModule.rawBodyPaths`, as honoured by `installRequestParsing`. It checks that a module-declared path is left unparsed, with the exact bytes kept on the request as `rawBody`. The path must match at a segment boundary under the module's own mount, case-insensitively. Other paths must not get `rawBody`.

## Key elements
- `jest.mock('../../src/modules', ...)`: replaces the module list with one fake module. It has `name: 'fake'`, `personalData: 'none'`, a mount at `/hooks`, and `rawBodyPaths: ['/webhook']`. `servedModuleNames` is an empty `Set`.
- `echoRaw`: handler that responds with `{ raw: request.rawBody?.toString() ?? null }`.
- `appWithParsing`: dynamically imports `installRequestParsing` from `src/app/security`, builds a bare Express app, installs the parsing, and adds a catch-all `POST /{*path}` route using `echoRaw`.
- `describe('rawBodyPaths')` has two tests:
  - **Match:** POSTing JSON to `/hooks/webhook`, `/Hooks/WebHook`, `/hooks/webhook?x=1` and `/hooks/webhook/sub` returns the body bytes unchanged, including odd whitespace (`'{ "b":1,   "a":2 }'`).
  - **No match:** `/hooks/other`, `/hooks/webhook-test` and `/webhook` return `{ raw: null }`.

## Relationships
- `src/app/security.ts`: the subject under test. Only `installRequestParsing` is used.
- `src/modules`: mocked so the test controls `enabledModules`. The paths are the test's own, not any real module's.

## Notes
- `appWithParsing` imports `security` dynamically so that it picks up the `jest.mock` of `src/modules`.
- The test app has no other middleware, so `rawBody` can only come from `installRequestParsing`.
- Requests use `Content-Type: application/json`.
