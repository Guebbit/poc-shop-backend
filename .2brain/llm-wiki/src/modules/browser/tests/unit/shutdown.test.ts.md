---
source: src/modules/browser/tests/unit/shutdown.test.ts
source_sha256: 1873efcc5aa375a42798fd3851bf6513af050246c5be70eb9a1a4c43c54fcd6c
context_sha256: 26f37c96d37f15fdd9c792b4e12784981ad7907f0f4705fe3755d0898ccc2067
generated_at: 2026-12-14T12:17:11.294941+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/browser/tests/unit/shutdown.test.ts

## Purpose
Unit test that checks how shutdown behaves when a PDF render is still in flight. It covers the path from `shutdownInfra` through the browser module's `settle` hook to the browser. Shutdown must wait for the render so the launched Chromium is closed rather than orphaned. It must also give up at the hook's share of the budget, so a hung render can't hold the process exit. `puppeteer-core` and every store that `shutdownInfra` closes are stubbed, so the test checks only ordering and the time ceiling.

## Key elements
- `calls`: an ordered log of `'browser closed'` and `'database closed'` events.
- `close`: a mocked browser `close` that records `'browser closed'`.
- `newPage`: a mocked page factory. Its `pdf()` returns a promise that stays pending until `releasePrint()` is called. `releasePrint` is reassigned each time `pdf()` is invoked.
- `jest.mock(...)` stubs:
  - `puppeteer-core`: `launch` resolves to `{ newPage, close }`.
  - Queue, cache, pubsub, limits-redis and i18n locale refresh.
  - Analytics and otel tracing.
  - Idempotency settle.
  - `stopDatabase`: re-implemented in `beforeEach` to record `'database closed'`.
- `nextTick`: waits 20 ms so a started render reaches its held `pdf()`.
- `stopWithBrowser`: calls `shutdownInfra(undefined, undefined, timeoutMs => browser.settle?.(timeoutMs) ?? Promise.resolve())`. This mirrors how `createStop` wires the module hook.
- Test 1, "waits for the render…":
  - Sets the shutdown timeout to 60000 ms and starts a render.
  - Starts shutdown, and `calls` is still empty.
  - After `releasePrint()`, the render resolves to a `Uint8Array`.
  - `calls` equals `['browser closed', 'database closed']`.
- Test 2, "gives up at the hook's share…":
  - Sets a 400 ms budget and leaves the render hung.
  - Shutdown still completes, and only `'database closed'` is recorded.
  - The wait is at least `budgetMs * SHUTDOWN_SHARES.modules - 20` and less than `budgetMs`.
  - It releases the print afterward so the next case starts clean.

## Relationships
- `src/infrastructure/runtime/server-lifecycle.ts`: provides `shutdownInfra` (the code under test) and `SHUTDOWN_SHARES`, whose `modules` share sets the expected wait ceiling.
- `src/infrastructure/runtime/database.ts`: `stopDatabase` is mocked here to record the order in which stores close.
- `src/modules/browser/module.ts`: its default export's `settle(timeoutMs)` hook is invoked through `shutdownInfra`.
- `src/modules/browser/services/pdf.ts`: `renderHtmlToPdf` starts the in-flight render against the mocked puppeteer.
- `tests/support/environment.ts`: `setEnvironment` sets `NODE_GRACEFUL_SHUTDOWN_TIMEOUT_MS`. It is imported here as `@tests/environment`.
- `src/modules/account/tests/unit/family-liveness.test.ts`: a related unit test. The file content shows no direct interaction with it.

## Notes
- The tests are order-dependent. The second test releases its held print at the end, so later cases start with nothing in flight.
- Timing assertions use real timers and a 20 ms tolerance, so they depend on wall-clock time.
