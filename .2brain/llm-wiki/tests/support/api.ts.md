---
source: tests/support/api.ts
source_sha256: 5cc4d7887ecbbb267e2b6eb3dcd64e594dd5b3d4d73fdb778a4832322aa6eb6c
context_sha256: f7ac4d634230fdf88a0c2b0431ef09251fcd0ac3be51e2950118afe5363897be
generated_at: 2026-12-14T15:57:29.925995+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/api.ts

## Purpose

Test helper that exposes the fully mounted express app to tests as an HTTP client. It builds the app once via `createApp()` and offers two ways to reach it: a supertest agent, or a real listening socket. It starts no server, Mongo connection, Redis or queue on its own. It is deliberately separate from `http.ts` so a test that needs only the app still works in a build that omits the modules `http.ts` imports.

## Key elements

- `app` (module-private): the result of `createApp()`, destructured once at import time. Every test in the same process shares this one instance.
- `api()`: returns a fresh `supertest` agent bound to `app`, for a single request.
- `listen()`: wraps `app` in a `node:http` server on port 0 (the OS picks a free port). It resolves to `{ server, port }`. This is for tests that need to hold a response open, such as a live stream, and read it with a plain `node:http` client.

## Relationships

- `src/app.ts`: provides `createApp()`, the only source of the app used here.
- The account module's contract tests (`account-view`, `api`, `code-delivery`, `lifecycle`, `login-paths`, `oauth`, `reauth`, `session-view`, `shop`, `two-factor`) and the shared `support.ts` in `src/modules/account/tests/contract/` are graph neighbors. They are the consumers of this helper.
- The integration tests `auth-events.test.ts`, `auth-hardening.test.ts` and `auth-races.test.ts` are also neighbors and consumers.

## Notes

- The app is shared per process, so state held in it persists across tests in the same file or worker.
- The caller of `listen()` must close the server. If streams are still held open, call `closeAllConnections()` first.
- `listen()` never rejects. It only resolves once the server is listening.
