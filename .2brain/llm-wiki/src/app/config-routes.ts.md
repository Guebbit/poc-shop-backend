---
source: src/app/config-routes.ts
source_sha256: 8a079231d941829e7de1075928079b54a55c61b727f8281cd4b88a52fd95574f
context_sha256: 326dec4b52732ee863ac5f74751b1e775c5f2a14cd2c15941739c4cdf22007f2
generated_at: 2026-12-14T10:42:17.953800+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/config-routes.ts

## Purpose
Defines the public `GET /config` endpoint: the single answer a client reads before it has a session. It returns the support email (`NODE_SUPPORT_EMAIL`) plus one member from each enabled module that has pre-sign-in data (e.g. `operator`). It lives here rather than in a module because the composed answer has no single owner. Each module supplies its own part and this file merges them without naming any. With no modules enabled, it still works and returns `supportEmail` alone.

## Key elements
- `router` — an Express `Router` exporting the `/config` route. `src/app/routes.ts` mounts it at `/`.
- `GET /config` handler — calls `publicConfig?.()` on every entry of `enabledModules` (using `{}` when a module has none) via `Promise.all`. It starts from `{ supportEmail: supportEmail() }`, merges each part in with `Object.assign`, and replies with `successResponse`.
- `CACHE_CONTROL` — `'public, max-age=60'`. Everything is read from the environment at boot, so nothing varies per request. A minute is short enough that a restart shows up soon.

## Relationships
- `src/app/routes.ts` — mounts this file's `router` at `/`.
- `src/modules.ts` — supplies `enabledModules`; each module's optional `publicConfig` provides its part of the answer.
- `src/infrastructure/adapters/config.ts` — provides `supportEmail()`.
- `src/infrastructure/http/response.ts` — provides `successResponse`, which sends the payload.
- `src/infrastructure/http/controller.ts` — provides `catchAs(response, 'getConfig')`, which handles rejections.
- `src/types/index.ts` — provides the `Config` type, used as `Partial<Config>`.
- `tests/contract/route-spec-parity.test.ts`, `tests/integration/language-neutral-routes.test.ts` — tests that cover the route. The source comments name a config contract test that checks the full `Config` shape.

## Notes
- `Cache-Control` is set only on success, overriding the app-wide `no-store` default. A refusal must never be cached.
- The answer is typed `Partial<Config>` because which members exist depends on the enabled modules. The full `Config` is checked by the contract test.
- The handler's `.catch` fires if a module's `publicConfig` rejects, for example when `NODE_ANTIBOT_PROVIDER` or `NODE_ANTIBOT_EMAIL_POLICY` names something this build doesn't have.
- Modules are merged with `Object.assign`, so each module must use its own keys. The code states that none share one.
