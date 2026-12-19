---
source: tests/unit/infrastructure/http/middlewares/connection-close.test.ts
<<<<<<< HEAD
source_sha256: 470a32a6e8f38d3d33a3813fcd840a1d088c0fc8ff63a54530ffb81874006e32
context_sha256: 836f75d70d43fe863dadbb7d6881ca1919d862d40a1672ba1b448ae6bc8816a5
generated_at: 2026-12-14T16:20:35.231742+00:00
=======
source_sha256: a7d322ee128f141c286c07e09d762c119b007ea6498cea8922c0fefb0c07403c
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T06:35:38.886374+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/connection-close.test.ts

## Purpose
<<<<<<< HEAD
Tests `closeWhileDraining` against a real Express server on real sockets. Whether a connection stays reusable is Node's own decision, based on the `Connection` header the middleware sets. The tests therefore check the response header over a keep-alive agent instead of mocking the request and response.

## Key elements
- **`beforeAll` / `afterAll`**: `beforeAll` builds an Express app with `closeWhileDraining` mounted, a `/` route that returns 200, and a `/slow` route that holds its response. It starts the app with `listenOn(app, 0, '127.0.0.1')` on an ephemeral port and creates a keep-alive `http.Agent`. `afterAll` destroys the agent and closes the server.
- **`get(path)`**: Makes one request through the shared keep-alive agent. It drains the body and resolves with the `IncomingMessage` once the response ends.
- **`expectSlow()` / `arrive` / `slowArrived` / `answerSlow`**: Coordination for the `/slow` route. `expectSlow()` arms the `slowArrived` promise, which resolves when the handler runs. `answerSlow()` releases the held response.
- **Test cases** (in `describe('closeWhileDraining')`):
  1. While serving, `connection` is `keep-alive`.
  2. A request that began before the drain signal gets `Connection: close`. The test starts `/slow`, waits for it to arrive, calls `markServerDraining()`, then answers.
  3. A request made after the signal also gets `Connection: close`.

## Relationships
- `src/infrastructure/http/middlewares/connection-close.ts`: provides `closeWhileDraining`, the middleware under test.
- `src/infrastructure/runtime/readiness.ts`: provides `markServerDraining()`, which the test calls to flip the process into the draining phase.
- `src/infrastructure/runtime/server-lifecycle.ts`: provides `listenOn`, used to start the test server.

## Notes
- The process phase is module state with no reset, so the tests depend on order. The serving case must run first and the draining cases after it. Reordering them or adding a serving-phase test after `markServerDraining()` would break the suite.
- The second case checks that the header is decided when the response is sent, not when the request arrives. The request starts while serving, and the drain signal comes before the response.
- All requests share one keep-alive agent, so a socket closed by the server would show up in the results.
=======
Unit tests for the `closeWhileDraining` Express middleware, run against real HTTP sockets. They check that the response's `Connection` header is `keep-alive` while the process is serving and `close` once it is draining. Whether the connection stays reusable is Node's own decision, based on the header the middleware sets.

## Key elements
- **`beforeEach`**: calls `jest.resetModules()` and re-imports `readiness`, `connection-close` and `server-lifecycle`. It then builds an Express app with `closeWhileDraining`, a `/` route that returns 200, and a `/slow` route that holds its response. The app listens on an ephemeral port at `127.0.0.1` via `listenOn(app, 0, '127.0.0.1')`. It also creates a keep-alive `http.Agent`.
- **`afterEach`**: destroys the agent and closes the server.
- **`get(path)`**: sends one request through the shared keep-alive agent. It drains the body and resolves with the `IncomingMessage` once the response ends.
- **`expectSlow()` / `slowArrived` / `arrive` / `answerSlow`**: coordination for `/slow`. `expectSlow()` arms a promise that resolves when the handler is reached. `answerSlow()` then sends the 200.
- **`markServerDraining`**: imported fresh per case from `@infrastructure/runtime/readiness`. It moves the process to the draining phase.
- **Test cases**:
  - While serving, `connection` is `keep-alive`.
  - A request that began before the drain signal and finished after it gets `close`.
  - A request that begins after the signal gets `close`.

## Relationships
The file has no graph neighbors. It imports these modules dynamically:
- `@infrastructure/http/middlewares/connection-close` (the unit under test)
- `@infrastructure/runtime/readiness`
- `@infrastructure/runtime/server-lifecycle`

It also uses `express` and Node's `http` and `net` types.

## Notes
- The process phase is module state with no reset. `jest.resetModules()` plus dynamic imports in `beforeEach` give each case a fresh module graph that starts in the serving phase, so results don't depend on test order.
- The keep-alive agent is shared by all requests in a case, so a socket that was wrongly closed would show up.
- `arrive` is declared with `let` after `beforeEach` but before any case runs. `expectSlow` reassigns it per case, and the `/slow` handler calls it.
- The `/slow` case checks that the header reflects the phase when the response is sent, not when the request arrived.
>>>>>>> core
