---
source: tests/integration/create-app-extension.test.ts
source_sha256: 0d487e39fafcb2aced1115703df553fd4fae237bb40444d279be0b95f92bb2a4
context_sha256: d47e9b03c71bf538dba227c1d621e7a6b76af48d394c987de185a3779af14995
generated_at: 2026-12-19T12:34:53.732904+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/create-app-extension.test.ts

## Purpose
Integration test for the `extension` option of `createApp` from `src/app.ts`. It checks that a process can add extra routes that are mounted before the 404 catch-all. It also checks the reverse: an app built without an extension has no extra routes. The only current user is the demo profile's control surface.

## Key elements
- **`describe('createApp({ extension })')`** is the single suite, with two tests that use `supertest` against the returned `app`.
- **Test "mounts the extension's routes ahead of the 404 catch-all"** calls `createApp` with an `extension.install(extended)` callback. The callback registers `GET /__extension` returning `{ mounted: true }`. The test expects status 200 and that body.
- **Test "mounts nothing when no extension is passed"** calls `createApp()` with no arguments and requests `/__extension`. It expects a 404.

## Relationships
- Imports `createApp` from `src/app.ts`. It destructures `{ app }` from the result and exercises the `extension` option's `install` hook, which receives the app to register routes on.

## Notes
- The second test matters most for production, because it guards against extension routes leaking into an app that was built without one.
- `/__extension` is a test-only route path used as a probe.
- The header comment says the `afterBoot` step, which sits between boot and listening, is not covered here. It is covered by a separate scenario test.
