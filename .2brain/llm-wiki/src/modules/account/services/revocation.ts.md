---
source: src/modules/account/services/revocation.ts
source_sha256: 33e11cdf69613302277a53057495e31c5ccc3cf467089cbba5694902118c2004
context_sha256: 8c5f737755aeac77db748d5f863d211b5e4259d5af10862752dafb47fec584ed
generated_at: 2026-12-14T11:40:43.086993+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/revocation.ts

## Purpose
Single entry point for ending an account's sessions. Given a cause from the `REVOCATION` table (in `src/modules/account/domain/revocation.ts`), it moves the session epoch (which invalidates live ACCESS tokens too) when the cause owns it, then deletes session rows and, if the cause requires, pending one-time links.

## Key elements
- `revokeFor(cause, userId)`: the public entry point. It runs `moveEpoch`, then `settle`.
- `sessionsRevokedAnnouncement(userId, reason)`: builds the `OutboxAnnouncement` for `ACCOUNT_SESSIONS_REVOKED`, with `{ userId, reason }` as the payload and `userId` as the aggregate id. It is exported so other code can build the same row.
- `moveEpoch` (private):
  - Does nothing if the cause's `epoch` is `'with-write'`.
  - Calls `accountUserService.bumpSessionEpoch(userId)` directly if the cause doesn't announce.
  - If the cause announces, bumps the epoch and writes the announcement together via `announceInTransaction`.
- `settle` (private): runs `sessionRepository.removeAll(userId)`. If the cause has `pending`, it also runs `removeTokens(userId, PENDING_TOKEN_TYPES)`. Errors are caught and logged as warnings.
- `PENDING_TOKEN_TYPES` (private): an explicit allowlist of password-reset, email-verify, email-change, MFA-challenge and deletion-restore token types.

## Relationships
- `src/modules/account/domain/revocation.ts`: supplies the `REVOCATION` table, the `announces` predicate, and the `RevocationCause` and `SessionsRevokedReason` types that drive the behavior here.
- `src/modules/users/friends/account.ts`: exports `accountUserService`, whose `bumpSessionEpoch` does the actual epoch bump. It accepts an optional session so it can join the outbox transaction.
- `src/kernel/outbox.ts`: `announceInTransaction` and `OutboxAnnouncement` are used to write the announcement atomically with the epoch bump.
- `src/modules/account/events.ts`: provides `ACCOUNT_SESSIONS_REVOKED`. The comments name `api-keys` as the subscriber.
- `src/modules/account/repository.ts`: exports `sessionRepository`, whose `removeAll` deletes the session rows.
- `src/modules/account/services/tokens.ts`: `removeTokens` deletes the pending links.
- `src/modules/account/token-types.ts`: provides the token type constants and the `VerificationTokenType` type.
- `src/infrastructure/adapters/logger.ts`: logs failures during `settle`.
- The graph also lists `account-deletion`, `logout`, `password`, `two-factor-enrollment`, `verification`, `session/jwt` and `module.ts` as neighbors. This file doesn't import any of them. They are presumably callers or consumers, but that isn't visible here.

## Notes
- **Epoch ownership:** a cause with `epoch: 'with-write'` rides the epoch in the credential's own write. Its caller must invoke `revokeFor` after that write, so that only the cleanup runs.
- **Best-effort cleanup:** `settle` errors are swallowed and logged. Once the epoch has moved, old tokens are already refused, so a cleanup failure doesn't fail the revocation.
- **Epoch errors propagate:** `moveEpoch` has no catch, so a failure to move the epoch rejects `revokeFor`.
- **Opt-in purging:** `PENDING_TOKEN_TYPES` is deliberately an allowlist, so new token kinds must opt in to being purged. The email-change undo token is excluded on purpose. Its flow ends the sessions first and spends the link afterward in the restore's transaction, so purging it here would kill the link before its action ran.
- **Announcement retries:** the announcement is written in the same transaction as the epoch bump. A failing subscriber is retried by the relay rather than skipped.
