---
source: src/modules/users/tests/unit/public-events.test.ts
source_sha256: e99967e32fe65a22c8aff0d25da8b8d6ce9a95a94ff859d904fa270ec024cfbe
context_sha256: 0c5b164ae1d49907f415a02bbcc1fc1d8b23a8218e42c5ddefce21694faf725a
generated_at: 2026-12-14T14:48:27.531085+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/unit/public-events.test.ts

## Purpose

Unit tests that pin down what webhook subscribers are told about a person. They check that the users module's manifest projects domain events into public events (event name plus payload) that carry ids only and never personal values.

## Key elements

- **`describe('the users module’s public events')`** is the single test suite in the file.
- **Erasure test**: looks up `usersModule.publicEvents[USER_ERASED]` and calls `toPublicEvent` with `{ userId: 'u1', email: 'a@b.c' }`. It expects `{ eventType: 'user.erased', data: { userId: 'u1' } }`, so the email is dropped.
- **Profile-change test**: looks up `usersModule.publicEvents[USER_PROFILE_CHANGED]` and calls `toPublicEvent` with `{ userId: 'u1', changed: ['email'] }`. It expects `{ eventType: 'user.updated', data: { userId: 'u1', changed: ['email'] } }`. Only the names of the changed fields are exposed, not their values.

## Relationships

- `src/modules/users/module.ts`: supplies the default export `usersModule`. Its `publicEvents` map, keyed by event constant, holds the `toPublicEvent` projections under test.
- `src/modules/users/events.ts`: supplies the `USER_ERASED` and `USER_PROFILE_CHANGED` constants, which are used as keys into `publicEvents`.
- `tests/support/stub.ts`: supplies `asStub` (imported via the `@tests/stub` alias). It builds the partial event objects passed to the projections.

## Notes

- Inputs are cast with `asStub<never>(...)` because the `toPublicEvent` slot takes `never`. This lets one registry hold every module's projections.
- The erasure test passes an `email` in the input on purpose, to show it does not appear in the output.
