---
source: tests/unit/infrastructure/runtime/readiness.test.ts
source_sha256: b09adefac212c937c0c6bcb9ab780ab72552aebf9b01f1866813ebc1b7111ce2
context_sha256: 0651a4de066ef9e1c739eaf0004a733894d8d5b5d164669fb779788be8d6deab
generated_at: 2026-12-14T16:30:22.135175+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/runtime/readiness.test.ts

## Purpose
Unit tests for the readiness phase that `GET /readyz` reads. They check that the server counts as ready only when it is listening, the database is connected, and it is not draining. Once draining, it never returns to ready.

## Key elements
- `load()` — helper that calls `jest.resetModules()` and re-imports `@infrastructure/runtime/readiness` and `@infrastructure/runtime/database` from the same module registry. Every case therefore starts with a fresh module whose phase is `booting`.
- `withReadyState(state)` — returned by `load()`. It uses `Object.defineProperty` to override the Mongoose `connection.readyState` (`1` = connected, `0` = not), so no real database is opened.
- `describe('isServerReady')` covers these cases:
  - false before `markServerListening()`, even with the database up;
  - true when listening and the database is connected;
  - false when listening but the database is not connected;
  - false after `markServerDraining()`;
  - false when `markServerListening()` is called after draining has already started.
- `describe('isServerDraining')` covers these cases:
  - false until `markServerDraining()`, then true;
  - stays true when `markServerListening()` is called after draining.

## Relationships
- `src/infrastructure/runtime/readiness.ts` — the module under test. The tests use its `isServerReady`, `isServerDraining`, `markServerListening` and `markServerDraining` exports.
- `src/infrastructure/runtime/database.ts` — supplies the Mongoose `connection`. The tests stub its `readyState` to simulate database up or down, which `isServerReady` depends on.

## Notes
- `readiness.ts` keeps `phase` as module-level state and exports no reset function, because production never moves it backwards. The tests get isolation by reloading modules per case rather than resetting state.
- The `readiness` and `database` modules must be imported together after `resetModules()`. Otherwise the stubbed `connection` would not be the one `readiness` reads.
- A late `markServerListening()` after draining must not undo draining. This is the boot-finishes-after-shutdown-signal race, and two tests cover it.
