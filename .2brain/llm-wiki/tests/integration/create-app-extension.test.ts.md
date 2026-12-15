---
source: tests/integration/create-app-extension.test.ts
generated_at: 2026-12-15T06:39:19.001054+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/create-app-extension.test.ts

## Purpose
Integration test for the `extension` option of `createApp` in `src/app.ts`. It checks that an extension can add routes ahead of the 404 catch-all, and that an app built without one has nothing extra mounted. The only current user of the option is the demo profile's control surface. The header comment says the no-extension case is the one that matters for production.

## Key elements
- `describe('createApp({ extension })')`: the single suite, with two tests.
- **Mounts extension routes test**: calls `createApp({ extension: { install } })`. `install` receives the Express app and registers `GET /__extension`, which returns `{ mounted: true }`. The test requests that path with supertest and expects status 200 and body `{ mounted: true }`. This shows the route is reachable and is not swallowed by the 404 catch-all.
- **Mounts nothing test**: calls `createApp()` with no arguments and requests `/__extension`. It expects 404.

## Relationships
- Imports `createApp` from `src/app.ts` and uses its returned `{ app }`. The tests exercise the `extension` option that `createApp` accepts, both with an extension and without one.

## Notes
- The tests send requests through supertest against the `app` object, so no server needs to be listening.
- `/__extension` is a test-only path. The 404 in the second test shows that nothing registers it by default.
- The tests don't cover `afterBoot`, the step between boot and listening. The header comment says that step is the demo's first scenario build and is covered by a separate test, `scenarios/demo-restore.test.ts`.
