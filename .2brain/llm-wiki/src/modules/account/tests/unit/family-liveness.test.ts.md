---
source: src/modules/account/tests/unit/family-liveness.test.ts
source_sha256: 7bbaaef83847f0da95ce06f9ff656aba1d52a8d006400e7a5777f9418a4cdb77
context_sha256: 6f63498ed901ad714786aac14ebef14e9a2a1d45e3cd604aa70339a07c26beed
generated_at: 2026-12-14T11:58:44.822492+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/family-liveness.test.ts

## Purpose
Unit tests for `resolveInLiveFamily` in `src/modules/account/session/family-liveness.ts`. They check the liveness rules for a session family: a family with no live row is revoked, a staff family past its idle limit or lifetime cap is ended, and other live requests count as activity unless they are passive. The session store is replaced with mocks, so these tests don't check what the repository's queries select. The integration suite covers that.

## Key elements
- **Repository mock**: `jest.mock('@modules/account/repository')` keeps the real module. It replaces `sessionRepository.familyActivity`, `touchFamily` and `removeFamily` with `jest.fn()`. `store` is a typed stub (`asStub`) over those three.
- **Callers**: `CUSTOMER` has no tenant or platform role. `STAFF` has the tenant role `editor`.
- **Helpers**:
  - `ago(seconds)` returns a past `Date`.
  - `resolve(caller, passive)` calls `resolveInLiveFamily('u1', 'f1', 'jwt', loader, { passive })`.
  - `clockOf` extracts `ok.sessionClock` from a result.
- **`beforeEach`**: resets all mocks and sets `NODE_SESSION_IDLE_TIME_STAFF=1800`. It makes `touchFamily` resolve `true` and `removeFamily` resolve `1`.
- **Cases covered**:
  - No live row gives `{ miss: 'revoked' }`.
  - A staff family idle for more than 1800s gives `{ miss: 'idle' }` and calls `removeFamily('u1','f1')`.
  - A staff family started more than 86,400s ago gives `{ miss: 'expired' }` and is removed, even if busy.
  - A busy staff family inside the cap is let through. Setting `NODE_SESSION_LIFETIME_STAFF=0` turns the cap off.
  - A customer family is never ended for age or idleness, and nothing is removed.
  - `touchFamily` is called when the request was never stamped or was stamped more than a minute ago. It is not called when the stamp is under a minute old.
  - A passive request is judged but never stamped.
  - A `touchFamily` rejection doesn't stop the request from being answered.
- **Session clock** (the clock handed back to the caller):
  - When this request writes the stamp, `lastActiveAt` is "now" and `startedAt` is kept.
  - A fresh saved stamp is kept as is, so the countdown never overstates.
  - A passive request keeps the saved stamp, even a stale one.

## Relationships
- Tests `src/modules/account/session/family-liveness.ts` directly.
- Partially mocks `src/modules/account/repository.ts`, replacing only three `sessionRepository` methods.
- Uses `asStub` from `tests/support/stub.ts` and `setEnvironment` from `tests/support/environment.ts`.
- The module doc says the integration suites cover what the store's queries select. Neighbors such as `revocation-causes`, `session-epoch` and `session-modes` fall in that group, but the file itself doesn't name them.

## Notes
- The `jest.mock` call comes before the imports of the module under test and the repository. Keep that order.
- The tests rely on the staff lifetime cap defaulting to roughly 86,400s (24h). They only override it to `0` in one case.
- The stamp throttle is one minute: a stamp at 10s is skipped, and stamps at 90s are written.
