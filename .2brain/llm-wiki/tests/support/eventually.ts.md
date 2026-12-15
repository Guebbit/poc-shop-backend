---
source: tests/support/eventually.ts
source_sha256: ed7e05bfcb36b0d399b1e9fce5de6c039e8a6e8ef3b514e457eb112abfa29ceb
context_sha256: 70792903d95a343079f24bbd1da862d4dab722c2d455ce5ac3b7c6f8e9bf1d73
generated_at: 2026-12-14T16:00:34.962939+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/eventually.ts

## Purpose
Test-support helpers for waiting on side effects that the code under test deliberately does not await (e.g. a detached mail enqueue or a fire-and-forget notice). They poll rather than sleep for a fixed time, so a fast machine returns immediately and a slow one gets the whole window.

## Key elements
- `eventually(done, windowMs = 3000)`: polls `done` (sync or async, may read a database) every 20 ms until it returns true or the window closes. It never throws on timeout. The assertion that follows the call is expected to fail with its own message.
- `retryUntil(attempt, deadlineMs, intervalMs)`: runs an async `attempt` until it resolves. Each rejection is retried after `intervalMs`. Once `deadlineMs` has passed, the last rejection is rethrown. It returns the resolved value (generic `T`).
- `pause(ms)`: private timer-based delay shared by both helpers. It is not exported.

## Relationships
The neighbors are consumers of these helpers.
- Integration and contract tests under `src/modules/*/tests/` (account, api-keys, cart, delivery, invoicing) use them to wait for asynchronous effects, such as mail sends and order or credit-note updates, before asserting.
- `src/modules/invoicing/tests/factories.ts` is a test helper that also depends on this file.
- `k8s/drill.ts` and `k8s/probe.ts` sit outside the test tree and also depend on it. The `retryUntil` description (a container or socket that is not up yet) fits their use, but the file itself does not show how they call it.

## Notes
- Choose the helper by failure mode. `eventually` fails silently and defers to a later assertion. `retryUntil` fails loudly with the final attempt's error.
- `retryUntil` checks the deadline only after a failed attempt (`Date.now() > deadline`), so it can run past `deadlineMs` by up to one attempt's duration plus the interval. It does not time out an attempt that hangs.
- `eventually` can also overrun `windowMs`, because a slow `done()` call is not interrupted.
