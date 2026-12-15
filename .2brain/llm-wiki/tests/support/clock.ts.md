---
source: tests/support/clock.ts
source_sha256: 866baf46857cfa9e79eacb60dbb211a035418a1fd37e46723b7e3cb34b743ab4
context_sha256: e6bade4be9b7a4405abc95037d4d83b79303677c0f37b2c1650c0754ae7ea209
generated_at: 2026-12-14T15:58:37.546108+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/clock.ts

## Purpose
A test helper that gives Jest tests a controllable wall clock for suites that also talk to a real Mongo. It fakes only `Date`. The MongoDB driver's own timers (heartbeats, socket timeouts, server selection) stay real, because faking them would freeze the driver and hang the round trip. This is enough because the rules under test read time in JavaScript (`Date.now()`, `new Date()`), not from the server.

## Key elements
- `REAL_TIMERS` (internal): the list of timer primitives passed to Jest's `doNotFake`: `setTimeout`, `clearTimeout`, `setInterval`, `clearInterval`, `setImmediate`, `clearImmediate`, `nextTick`, `hrtime`, `performance` and `queueMicrotask`.
- `freezeDate(at = Date.now())`: calls `jest.useFakeTimers({ doNotFake: [...REAL_TIMERS] })` and sets the system time to `at` (a number or a `Date`). `Date.now()` then returns that instant until the clock is moved.
- `advanceDate(ms)`: moves a clock frozen by `freezeDate` forward by `ms` via `jest.setSystemTime(Date.now() + ms)`. It does not wait and does not fire any scheduled timers.

## Relationships
Used by integration and contract tests across several modules:
- account: `auth-events`, `email-change-door`, `jwt`, `oauth-links`, `session-family`, `session-modes`, plus the contract tests `api.contract.test.ts` and `reauth.contract.test.ts` under `src/modules/account/tests/contract/`
- api-keys: `activity`, `outcomes`, plus the contract test `api-keys.contract.test.ts` under `src/modules/api-keys/tests/contract/`
- cart: `checkout-version`
- delivery: `preorder-late`, plus the contract test `api.contract.test.ts` under `src/modules/delivery/tests/contract/`
- invoicing: `issue-credit-note`

It depends on the global `jest` object and has no imports of its own.

## Notes
- Callers should restore real timers afterwards with `jest.useRealTimers()`, in an `afterEach` or a `finally`.
- Because timers are real, advancing the date never triggers `setTimeout`/`setInterval` callbacks. Tests that depend on timers firing must handle that separately.
- Anything that gets time from the Mongo server rather than from JavaScript would not follow this fake clock.
- `advanceDate` is meant to follow `freezeDate`. The comments describe it as moving a clock frozen by `freezeDate`.
