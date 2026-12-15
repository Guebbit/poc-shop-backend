---
source: tests/support/setup-fail-on-warning.ts
source_sha256: 240102009cb3452a358b5d49283bb49065e1b5ae343027a6b11ecefda996e974
context_sha256: 136fa0abf5af8563d379d67bc507812d06c78d971066db61ebf4c19e98898a6e
generated_at: 2026-12-14T16:05:42.116188+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/setup-fail-on-warning.ts

## Purpose
A Jest per-test-file bootstrap that makes an undeclared warning fail the test case that caused it. Deprecations, leaked listeners and driver warnings are treated as findings rather than noise in a green run. It covers `console.warn`, `console.error` and `process` `'warning'` events.

## Key elements
- `nextTick`: Node's real `process.nextTick`, captured at module load so that fake timers (which replace the sandbox's copy) can't stall it.
- `flushPendingWarnings()`: returns a promise that settles after one real tick. Node queues each emitted warning on the next tick, so this lets in-flight warnings be delivered before the next step.
- `beforeEach` hook: flushes pending warnings (dropping what the previous case left in flight), then calls `warnings.start()` to begin watching with an empty slate.
- `afterEach` hook: flushes pending warnings, then calls `warnings.finish()`, which fails on any warning that wasn't declared.

## Relationships
- Imports `warnings` from `tests/support/expect-warning.ts`, which holds the start/finish tracking logic. That file is also where a test case declares a warning it expects. This file only drives the lifecycle calls.

## Notes
- It must be registered as a `setupFilesAfterEnv` entry, because it uses Jest's `beforeEach`/`afterEach` globals.
- The flush in both hooks keeps a warning from landing on the case that follows the one that caused it.
- The module docs say `process` `'warning'` events are forwarded in by `test-environment.ts`.
