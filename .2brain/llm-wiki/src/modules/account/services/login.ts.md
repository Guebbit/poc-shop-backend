---
source: src/modules/account/services/login.ts
source_sha256: 27963a050655af95797416506d3d8c57540611626edc7300e2fd11918c761977
context_sha256: 13b2661cfaa143fd7f5c7cb708bd2223e2e1b023ad9c180433a6a92111e257f5
generated_at: 2026-12-14T11:37:59.708068+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/login.ts

## Purpose
Proves a password. `login` authenticates a stranger by email/password; `verifyOwnPassword` re-confirms a signed-in caller's own password before a sensitive action. Neither creates a session (that lives in `../session/session`).

## Key elements
- `DUMMY_PASSWORD_HASH` (module constant): an argon2id hash of a random throwaway password, computed once at import via `accountUserService.hashPasswordSync`. It is compared against when an email is unknown, so "no such account" takes as long as "wrong password" and the response time can't be used to enumerate registered addresses.
- `login(body: unknown)`: parses `body` against the strict `LoginBody` schema and returns a 422 reject (via `validationErrors`) on failure, including unknown keys. Otherwise it calls `accountUserService.findForLogin(email)`, which returns the `select:false` `password` field. It then verifies the password against the stored hash, or against the dummy hash if no user was found. It returns a 401 reject (`account.login.wrong-data`) if there is no user, the password doesn't match, or the user is neither `isAuthenticatable` nor `isRestorable`. Otherwise it returns `generateSuccess(user)`. Database errors go through `rejectDatabaseEnvelope('auth', error)`.
- `verifyOwnPassword(userId, password, wrongKey)`: runs inside `withOwnAccount`. It returns the user on a match. It returns a 422 reject with `t(wrongKey)` on a mismatch or when the account has no stored password (for example an OAuth-only account).

## Relationships
- `src/modules/users/friends/account.ts` (`accountUserService`): supplies `hashPasswordSync`, `findForLogin` and `verifyPassword`.
- `src/modules/users/index.ts` (with `authenticatable.ts` and `model.ts`): supplies `isAuthenticatable`, `isRestorable` and the `UserDocument` type.
- `src/modules/account/services/caller.ts` (`withOwnAccount`): resolves the caller's own user for `verifyOwnPassword`.
- `src/infrastructure/http/response.ts`: `generateSuccess`, `generateReject`, `validationErrors` and the `ResponseSuccess`/`ResponseReject` types.
- `src/infrastructure/http/errors.ts`: `rejectDatabaseEnvelope` maps login lookup failures to a response.
- `src/infrastructure/i18n/index.ts`: `t` translates the reject messages.
- `src/modules/account/services/password.ts` and `src/modules/account/services/index.ts` are graph neighbors, but this file does not import them.

## Notes
- A user in the grace period of their own deletion (`isRestorable`) is returned as a success. The caller is then expected to offer a restore instead of minting a session. An account whose grace has run out since the query is refused with the same 401 as a wrong password.
- The miss path deliberately still runs the hash comparison. Returning early on an unknown email would reopen the timing oracle.
- `verifyOwnPassword` uses 422, not 401, on a miss. A 401 would look like "session expired" to a client interceptor and could log out a valid session. Each caller supplies its own i18n `wrongKey`.
- Hashing the dummy password happens at module import, which adds a one-time boot cost.
