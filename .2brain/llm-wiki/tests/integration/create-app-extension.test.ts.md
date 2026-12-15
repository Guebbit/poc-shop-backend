---
source: tests/integration/create-app-extension.test.ts
generated_at: 2026-12-14T15:35:58.716774+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/create-app-extension.test.ts

## Purpose
Integration test for the `extension` option of `createApp` in `src/app.ts`. It checks that a process can bolt on extra routes, and that an app built without an extension carries nothing extra. The demo profile's control surface is the only current user of the option.

## Key elements
- **`describe('createApp({ extension })')`**: the single test suite, with two cases using `supertest`.
- **Mounts routes ahead of the 404 catch-all**: passes `extension.install`, which registers `GET /__extension` returning `{ mounted: true }`. The test expects a 200 with that body, so the route is reachable before the 404 handler.
- **Mounts nothing without an extension**: calls `createApp()` with no arguments and expects `GET /__extension` to return 404. This is the production-relevant property.

## Relationships
- Imports `createApp` from `src/app.ts` and uses the `app` it returns, driven through `supertest`.

## Notes
- `/__extension` is a test-only route path, used to probe whether the extension was mounted.
- `extension.install` receives the Express-style app, here named `extended`, and registers routes on it directly.
- The header comment says the `afterBoot` step, between boot and listening, is the demo's first scenario build, and that it is covered elsewhere (`scenarios/demo-restore.test.ts`), not by this file.
