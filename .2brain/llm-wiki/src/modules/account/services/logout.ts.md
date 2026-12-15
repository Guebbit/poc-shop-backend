---
source: src/modules/account/services/logout.ts
source_sha256: 1754dba7dec5d7c0e027e585ebe4000bbdb23015be57a8d88e20aa3acd3b7e88
context_sha256: 95a2991c9910a8957ddc9285350579a221dd602df0ff3a93dfd5156c09f65aac
generated_at: 2026-12-14T11:38:09.081301+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/logout.ts

## Purpose
Implements the account module's deliberate session-ending operations: revoking one of the caller's own sessions, logging out of the current session, and logging out everywhere. It also records the audit and analytics events for each.

## Key elements
- **`SessionRevocation`** (interface): result of revoking a session. `revoked` means a session matched and was removed. `current` means the removed session was the one the caller's credential names.
- **`isOwnFamily`** (private): hashes the credential and looks up the session row with `sessionRepository.findByHash`. It returns true if the row's `userId` and `familyId` match. It matches by family, not by row, so a `jwt` cookie one rotation behind still counts.
- **`sessionRevoke(userId, sessionId, credential, context)`**: checks `isOwnFamily` first, because the credential names nothing after the delete. It then calls `sessionRepository.removeFamily(userId, sessionId)`. It records `AUTH_SESSION_REVOKED` (success) only if something was removed. It returns `{ revoked, current }`, where `current` is true only if a session was removed and it was the caller's own.
- **`logoutCurrentSession(credential, context)`**: removes the session family named by the hashed credential, if there is one. It always records `AUTH_LOGGED_OUT` and emits `USER_LOGGED_OUT` with `scope: 'session'`. A missing cookie is not a failure.
- **`logoutEverywhere(userId, context)`**: looks up the user with `accountUserService.findAuthenticatableById`.
  - If the user is not found, it returns `generateReject(401, [])`.
  - Otherwise it calls `revokeFor('logout-all', user.id)` and returns `generateSuccess(user)`.
  - Errors are mapped with `rejectDatabaseEnvelope('auth', error)`.
  - It records `AUTH_LOGGED_OUT_EVERYWHERE` with a success or failure outcome.
  - On success only, it emits `USER_LOGGED_OUT` with `scope: 'everywhere'`.

## Relationships
- **`./revocation`**: `revokeFor('logout-all', …)` does the account-wide revocation. Per the doc comment, every session goes and the session epoch moves.
- **`../repository`**: `sessionRepository` provides `findByHash`, `removeFamily` and `removeFamilyByHash`.
- **`@infrastructure/security/hash-token`**: `hashToken` hashes credentials before lookup or removal.
- **`@modules/users/friends/account`** and **`@modules/users`**: `accountUserService` supplies the user lookup, and `UserDocument` is the result type.
- **`@infrastructure/http/response`** and **`@infrastructure/http/errors`**: `generateSuccess`, `generateReject` and the `ResponseSuccess`/`ResponseReject` types build the result envelopes. `rejectDatabaseEnvelope` converts thrown errors into rejects.
- **`@infrastructure/observability/audit`** and **`../audit`**: `recordAudit` and the `accountAuditActions` constants.
- **`@infrastructure/observability/analytics`** and **`../analytics`**: `emitAnalyticsEvent`, `buildAnalyticsBase` and the `accountAnalyticsEvents` constants.
- **`@types`**: `CallerContext`.

## Notes
- `sessionRevoke` audits only when a session actually matched. `deleteSession` reports the same 404 for an invented id, someone else's session, or a stale one, so auditing unmatched cases would misrepresent a revoke that never happened.
- The single-session logout route authenticates by cookie alone, so analytics `distinctId` falls back to `'anonymous'`. Under PostHog these events don't attribute to a person. Under Umami the visitor is still separated by an IP + user-agent hash.
- Both logout flavours share the event name `USER_LOGGED_OUT` and differ only by `scope`. Splitting the name would skew logout-rate funnels.
- `logoutEverywhere` also signs out the caller, deliberately. It returns 401 rather than 404 for a missing user, because `openapi.yaml` declares no 404 for `logoutAll`. A failed revocation is a refusal, never a 200, and it emits no analytics event.
