---
source: tests/unit/scenarios/development-transports.test.ts
source_sha256: a4dd732f25144f02a9df5e4f408da930e80bc21cfaf2c0d2ff67a523f076f890
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:34:45.129845+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/development-transports.test.ts

## Purpose
A drift-guard test. It checks that the mail transports `registerDoubles` registers match the `DEVELOPMENT_TRANSPORTS` list the production mail adapter keeps to explain a refusal. Production code may not import `scenarios/`, so the two lists are written separately, and this test is the only thing that notices if they diverge.

## Key elements
- **Single test: `names exactly the transports the development doubles register`**
  - Calls `jest.resetModules()`. The suite's setup has already registered the doubles, so the modules are loaded again.
  - Uses `jest.doMock` on `@infrastructure/adapters/mail-transports`. The mock keeps the real module's exports (via `jest.requireActual`) and replaces `registerMailTransport` with a `jest.fn` that records its calls.
  - Imports `registerDoubles` from `@scenarios/support/doubles/register` and `DEVELOPMENT_TRANSPORTS` from the mocked `mail-transports` module.
  - Calls `registerDoubles()`, collects the first argument (the name) of each `registerMailTransport` call, and asserts that the sorted `DEVELOPMENT_TRANSPORTS` equals the sorted registered names.

## Relationships
No graph neighbors. It touches two modules by alias import:
- `@scenarios/support/doubles/register`: provides `registerDoubles`, the code under test.
- `@infrastructure/adapters/mail-transports`: provides `DEVELOPMENT_TRANSPORTS` and `registerMailTransport`. The latter is replaced by a spy.

## Notes
- Comparison is order-insensitive, since both sides are sorted. A transport missing from either side fails the test, and so does an extra one.
- Modules are imported dynamically after `doMock`, so the spy is in place when `register` loads.
- Only the name argument is checked. The second argument to `registerMailTransport` (the transport) is typed `unknown` and ignored.
