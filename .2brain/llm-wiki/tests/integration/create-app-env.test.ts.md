---
source: tests/integration/create-app-env.test.ts
source_sha256: cdc07d9b6cd72c8b98eef4fff37f3c3c7ca3ab2bf9d4c3555fdb4fdadea5c07f
context_sha256: d91c5f91ad67cc63ade753c927badec01955c4647d18dc7860d0a1155b2b086e
generated_at: 2026-12-14T15:35:51.721284+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/create-app-env.test.ts

## Purpose
Integration tests for the `env` option of `createApp`. They verify that an environment object passed in is used by the config slices, goes through the real boot-time validation, and never modifies `process.env`.

## Key elements
- **`describe('createApp({ env })')`** is the only suite. It has four tests:
  - **Injected value is read:** `createApp({ env: { NODE_JSON_BODY_LIMIT: '7kb' } })` makes `appConfig().NODE_JSON_BODY_LIMIT` return `'7kb'`.
  - **`process.env` untouched:** after injecting `NODE_JSON_BODY_LIMIT: '8kb'`, `process.env.NODE_JSON_BODY_LIMIT` is not `'8kb'`.
  - **Parser rejection:** an injected `NODE_HTTP_HEADERS_TIMEOUT_MS: 'soon'` makes `createApp` throw an error whose message matches `NODE_HTTP_HEADERS_TIMEOUT_MS`.
  - **`undefined` unsets:** injecting `NODE_JSON_BODY_LIMIT: undefined` makes `appConfig().NODE_JSON_BODY_LIMIT` fall back to `'100kb'`.

## Relationships
- **`src/app.ts`** provides `createApp`, the function under test. It accepts the `env` option, builds the app, and throws when a value is invalid.
- **`src/app/config.ts`** (imported as `@app/config`) provides `appConfig()`. The tests call it after `createApp` to confirm which values the config slice sees.

## Notes
- The tests read `appConfig()` after `createApp` returns, without passing the env again. This suggests `createApp` sets the config source that the slices read, but the file doesn't show how.
- The `'100kb'` expectation in the `undefined` test is the default for `NODE_JSON_BODY_LIMIT`. It is hard-coded here, so it must be updated if the default changes.
- The `process.env` test only asserts the value is not `'8kb'`. It does not assert that `process.env` is unchanged in general.
