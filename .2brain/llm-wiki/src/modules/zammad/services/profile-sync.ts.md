---
source: src/modules/zammad/services/profile-sync.ts
generated_at: 2026-12-19T12:29:39.292189+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/services/profile-sync.ts

## Purpose
Keeps a Zammad customer's email in step with the account it is mapped to. When an account's email changes, the file records a pending sync row. A scheduled sweep then reads the account's current address and overwrites the customer's with it. The event carries only field names, never values, so a stale event cannot write stale data. A burst of changes collapses into one call. Only the email is sent.

## Key elements
- `onProfileChanged(event)`: subscriber for `user.profile_changed`. When Zammad is enabled and `email` is in `event.changed`, it looks up the account's customer mapping with `findCustomer`. If a mapping exists, it calls `requestProfileSync`. Otherwise it does nothing.
- `sweepProfiles()`: the scheduled pass. It returns `0` while Zammad is disabled (`zammadEnabled()` is false, i.e. the URL is unset). Otherwise it drains up to `PASS_LIMIT` (100) rows and returns how many were handled.
- `drain(remaining)` (private): recursively claims one due row at a time with `claimDueProfileSync`, syncs it, and continues until the limit is reached or no row is due.
- `syncOne(row)` (private): loads the user (`userService.getById`) and the customer mapping together.
  - If both exist, it calls `updateCustomer(mapping.zammadUserId, user.email)` and then `finishProfileSync`.
  - If the user is erased or the mapping is missing, it drops the row.
  - Any error goes to `failed`.
- `failed(row, error)` (private): handles failures.
  - HTTP 422 (the address belongs to another customer) or 404 (the customer is gone) is permanent. It logs an error and drops the row.
  - When `attempts + 1` reaches `NODE_OUTBOX_MAX_ATTEMPTS`, it logs an error and drops the row.
  - Otherwise it logs a warning and reschedules the row with `outboxBackoffMs(attempts)`.

## Relationships
- `src/modules/zammad/repository.ts`: provides all row persistence and lookups: `requestProfileSync`, `claimDueProfileSync`, `finishProfileSync`, `dropProfileSync`, `rescheduleProfileSync` and `findCustomer`.
- `src/modules/zammad/client.ts`: provides `updateCustomer` and `ZammadRequestError`. The error's `status` decides whether a failure is permanent.
- `src/modules/zammad/config.ts`: `zammadEnabled()` gates both entry points.
- `src/modules/zammad/model.ts`: supplies the `ZammadProfileSyncDocument` type.
- `src/modules/users/index.ts`: exports `userService`, whose `getById` supplies the current email.
- `src/kernel/events.ts`: supplies the `DomainEventMap['user.profile_changed']` type.
- `src/kernel/outbox.ts` and `src/kernel/config.ts`: `outboxBackoffMs` and `outboxConfig().NODE_OUTBOX_MAX_ATTEMPTS` set the retry timing and limit. The file reuses the outbox's retry policy.
- `src/infrastructure/adapters/logger.ts`: logs failures and drops.

## Notes
- Permanent Zammad refusals are dropped after logging. The file's comment says staff then move the tickets by hand, and points to a guide entry.
- `failed` computes `attempts` as `row.attempts + 1`. Rows are processed sequentially within a pass, not in parallel.
- Only accounts that already have a Zammad customer mapping get a sync row. An account that never wrote to the help desk is skipped.
