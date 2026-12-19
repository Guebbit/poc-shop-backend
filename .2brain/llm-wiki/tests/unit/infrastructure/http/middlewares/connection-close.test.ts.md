---
source: tests/unit/infrastructure/http/middlewares/connection-close.test.ts
source_sha256: a7d322ee128f141c286c07e09d762c119b007ea6498cea8922c0fefb0c07403c
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T12:44:56.124246+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/connection-close.test.ts

## Purpose
Tests `closeWhileDraining` against real HTTP sockets and a real keep-alive agent. Whether a connection stays reusable is Node's own decision, based on the `Connection` header the middleware sets. The tests therefore check the header the client actually receives. They don't check calls on a mocked response.

## Key elements
- **`beforeEach`**: calls `jest.resetModules()`, then dynamically imports `markServerDraining` (`@infrastructure/runtime/readiness`), `closeWhileDraining` (`@infrastructure/http/middlewares/connection-close`) and `listenOn` (`@infrastructure/runtime/server-lifecycle`). It builds an Express app with the middleware, a `/` route returning 200 and a `/slow` route that holds its response. It then starts the app on an ephemeral port at `127.0.0.1` and creates a `keepAlive` `http.Agent`.
- **`afterEach`**: destroys the agent and closes the server.
- **`get(path)`**: sends one request through the shared keep-alive agent. It resolves with the response once the body has ended.
- **`expectSlow()` / `arrive` / `slowArrived` / `answerSlow`**: coordination for `/slow`. `expectSlow()` arms `slowArrived`. The handler calls `arrive()` when the request reaches it and stores `answerSlow` so the test can release the response later.
- **Test cases** (in `describe('closeWhileDraining')`):
  - While serving, `Connection` is `keep-alive`.
  - A request that began before `markServerDraining()` and is answered after it gets `Connection: close`.
  - A request that begins after `markServerDraining()` gets `Connection: close`.

## Relationships
- Imports the middleware from `@infrastructure/http/middlewares/connection-close`.
- Uses `markServerDraining` from `@infrastructure/runtime/readiness` to switch the process phase.
- Uses `listenOn` from `@infrastructure/runtime/server-lifecycle` to start the server.
- Uses `express` and `node:http`.
- No other files are linked in the dependency graph.

## Notes
- The process phase is module state with no reset. Every case calls `jest.resetModules()` and re-imports the modules, so each case starts in the serving phase whatever order the cases run in. `markServerDraining` must come from the same fresh module instance as the middleware.
- The `/slow` case makes the header decision happen at response time. The request starts while serving, the phase changes, and only then is the response sent.
- `arrive` is declared with `let` below `beforeEach`. It is only reassigned by `expectSlow()` inside a test, after setup has run.
