---
source: src/modules/users/authenticatable.ts
source_sha256: 0b0bcb10918e8c25486b9cbe7fae70ac758ece0bc5adaff3b8b1b9b01a8ae4be
context_sha256: e458ecb613235c88f8ef40d0a2ca3eda2f284073789aa723a77374348ab3e7b3
generated_at: 2026-12-14T14:33:09.018736+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/authenticatable.ts

## Purpose
Defines "may this account authenticate?" as a single specification, expressed two ways: a Mongo filter for queries and a predicate for documents already loaded. Both give the same answer for every account state, so query-based and check-based code paths cannot disagree about banned or soft-deleted accounts.

## Key elements
- `AUTHENTICATABLE_FILTER` — constant `{ active: { $ne: false }, deletedAt: null }` for login-adjacent lookups.
  - `$ne: false` is used rather than `true`, so a document with no `active` field counts as enabled.
  - `deletedAt: null` matches both a missing and a null field, and is written explicitly instead of relying on `undefined` driver behavior.
- `isAuthenticatable(user)` — predicate twin of the filter, for accounts loaded without it (e.g. a refresh, a mint, an OAuth match by address). Returns `user.active !== false && !user.deletedAt`. Takes `Pick<UserDocument, 'active' | 'deletedAt'>`.
- `isRestorable(user, now = new Date())` — whether an account locked by its owner's own deletion can still be restored. It requires all of the following:
  - `active !== false` (not banned)
  - `deletedBy === 'owner'`
  - `purgeAt` set and later than `now`

## Relationships
- Imports only the `UserDocument` type from `src/modules/users/model.ts`.
- Neighbors in the graph that are consumers or tests of these exports:
  - `src/modules/account/controllers/` (`post-login`, `post-login-2fa`, `get-oauth-callback`) and `src/modules/account/services/` (`login`, `oauth`, `deletion-sign-in`)
  - `src/modules/stock-alerts/service.ts`
  - `src/modules/users/repository.ts` and `src/modules/users/services/index.ts`
  - `src/modules/users/tests/integration/authenticatable.test.ts` and `scheduled-deletion.test.ts`
- The file itself does not show which neighbor uses which export. `isRestorable` is evidently meant for the owner-scheduled-deletion flow (the `scheduled-deletion` test and `deletion-sign-in` service are neighbors).

## Notes
- The filter and the predicate must stay in agreement. Change one and the other has to change with it.
- A banned account (`active === false`) is never restorable, whatever deletion it scheduled.
- An account past `purgeAt` is not restorable and waits only for the purge job.
- `isRestorable` does not check `deletedAt`. It only checks the owner-deletion fields.
