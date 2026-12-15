---
source: src/modules/account/tests/unit/session-listing.test.ts
source_sha256: 2d3653a419b151c1bc9548799ff84cff0a44447a7fc54182572c6b743cb3514a
context_sha256: 3ccf95da11e5f4b2f8dcc35e422be8249b592c0adb34fc4cf8c556d72c321901
generated_at: 2026-12-14T12:00:02.876222+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/session-listing.test.ts

## Purpose
Unit tests for the session list that `src/modules/account/session/listing.ts` publishes in both modes. They check three things: one entry per sign-in however many rows a rotation race left, the caller's own session marked, and optional fields left absent rather than invented. The session store is replaced with a mock. What `listLive` actually selects is covered by the integration suite, not here.

## Key elements
- **Module mocks** (`jest.mock`): each spreads the real module and overrides one member with a `jest.fn()`.
  - `sessionRepository.listLive` in `@modules/account/repository`.
  - `accountUserService.findAuthenticatableById` in `@modules/users/friends/account`.
  - `accessService.rolesOf` in `@modules/access`, which defaults to `{ tenant: null, platform: null }`.
- **`row(familyId, overrides)`**: builds a live `SessionRow` stub with a fresh `_id`, a jwt mode, a random `tokenHash` and a 7-day window starting `2026-10-01T10:00:00Z`. A row's `_id` decides which row of a family is newer.
- **`USER_ID`**: the account every case lists.
- **`listLive` / `findAuthenticatableById`**: typed handles on the mocks, obtained with `asStub`.
- **`beforeEach`**: calls `jest.resetAllMocks()`, then restores the default roles and a user of `{ id: USER_ID }`.
- **`describe('newestPerFamily')`**: keeps the later-written row per family whatever the input order. It keeps every family, in the given order.
- **`describe('listSessions')`**:
  - Each entry has `id` (the family id), `createdAt`, `expiration` and `current`.
  - The caller's own session is marked `current`. This also holds when the caller presents the older row of a family, inside the grace window.
  - Nothing is marked current when the caller has no credential of its own.
  - `lastUsedAt` and `device` appear only when the row has them.
- **`describe('listSessions and the account epoch')`**: a row whose `authTime` predates the user's `tokensValidAfter` is dropped. A row with no stored `authTime` is kept.
- **`describe('listSessions and the staff idle timeout')`**: a session with a day-old `lastUsedAt` is hidden when `rolesOf` returns a tenant role (`editor`). It is kept when there are no roles.

## Relationships
- `src/modules/account/session/listing.ts`: the module under test. The file imports `listSessions` and `newestPerFamily` from it.
- `src/modules/account/repository.ts`: provides `sessionRepository` and the `SessionRow` type. The tests replace `listLive`.
- `src/modules/users/friends/account.ts`: provides `accountUserService`. The tests stub `findAuthenticatableById` for the epoch check.
- `src/modules/access/index.ts`: provides `accessService`. The tests stub `rolesOf` for the staff idle check. `src/modules/access/services/index.ts` is a graph neighbor, but the file does not reference it directly.
- `src/infrastructure/security/hash-token.ts`: provides `hashToken`, which builds the row token hashes. The tests pass raw tokens such as `'mine'` as the caller's credential and expect them to match the hashed rows.
- `tests/support/stub.ts`: provides `asStub`, used for the typed mock handles and the `SessionRow` stubs.

## Notes
- The `sessionRepository`, `accountUserService` and `accessService` mocks spread the real objects and replace only one method. Everything else on them stays real.
- `jest.resetAllMocks()` clears the default `rolesOf` implementation, so `beforeEach` sets it again.
- The idle-timeout test computes staleness from `Date.now()` (24 hours ago). It does not use fake timers.
