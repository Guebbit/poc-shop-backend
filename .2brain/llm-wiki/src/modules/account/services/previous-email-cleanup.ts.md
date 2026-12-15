---
source: src/modules/account/services/previous-email-cleanup.ts
source_sha256: 9977a2bbd34690f761e2db20b8e65d436a43c2c321e6d44b8971832309fafa81
context_sha256: 4ddc0d834fc62a9560bccbdc259534dbeedaad0c723139d0059ca9d39e0001a1
generated_at: 2026-12-14T11:39:34.415526+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/previous-email-cleanup.ts

## Purpose
Implements the nightly `reap:previous-emails` sweep. When a user changes their email, the old address is kept so an undo link can restore it. Once that undo link is no longer live, this sweep forgets the previous address (data minimisation). Expired sessions and one-time tokens need no sweep, because each row carries its own TTL date and the database deletes it.

## Key elements
- `reapLapsedPreviousEmails(): Promise<number>` is the only export. It does the following:
  1. Asks `verificationTokenRepository.userIdsWithLive(EMAIL_CHANGE_UNDO_TOKEN_TYPE, new Date())` for the users who still have a live undo token.
  2. Passes those IDs to `accountUserService.clearLapsedPreviousEmail(keep)`.
  3. Resolves to the number of accounts cleared.

## Relationships
- **`src/modules/account/repository.ts`**: supplies `verificationTokenRepository`, whose `userIdsWithLive` lists the users whose undo token is still live.
- **`src/modules/account/token-types.ts`**: supplies `EMAIL_CHANGE_UNDO_TOKEN_TYPE`, the token type to check.
- **`src/modules/users/friends/account.ts`**: supplies `accountUserService`, whose `clearLapsedPreviousEmail` clears the previous address on every account except the IDs passed in.
- **`src/modules/account/jobs.ts` and `src/modules/account/services/index.ts`**: neighbors in the dependency graph. This file does not import either of them, and its content doesn't show how they use it.

## Notes
- "Lapsed" means there is no live undo token. A token that expired, was spent, or was revoked all count the same.
- The service is given the users to keep, not the users to clear. Every other account in the `changed` state has its previous address forgotten.
- This corresponds to the `lapse` edge in `src/modules/account/domain/email-change.ts`. The undo link lasts 7 days.
