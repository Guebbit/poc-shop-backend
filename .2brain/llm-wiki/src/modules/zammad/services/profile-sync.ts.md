---
source: src/modules/zammad/services/profile-sync.ts
generated_at: 2026-12-15T06:36:07.135658+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/services/profile-sync.ts

## Purpose
Keeps a Zammad customer's email address in step with the account it is mapped to. A `user.profile_changed` subscriber records one pending-sync row per account. A scheduled sweep later reads the account's current email and overwrites the customer's address. Because the event carries only field names, never values, a stale event cannot write stale data, and a burst of changes collapses into one call. Only the email is sent.

## Key elements
- `onProfileChanged(event)`: event subscriber. If Zammad is enabled, the changed fields include `email`, and the account has a Zammad customer mapping (`findCustomer`), it calls `requestProfileSync`. Otherwise it does nothing.
- `sweepProfiles()`: the scheduled pass. It returns `0` when Zammad is not enabled. Otherwise it drains up to `PASS_LIMIT` (100) rows and returns how many were handled.
- `drain(remaining)` (internal): claims due rows with `claimDueProfileSync` and syncs them one at a time, recursing until no row is due or the limit is reached.
- `syncOne(row)` (internal): loads the current user and the customer mapping. If both exist, it calls `updateCustomer(zammadUserId, user.email)` and then `finishProfileSync`. If the user is erased or the mapping is missing, it drops the row. Any error goes to `failed`.
- `failed(row, error)` (internal): failure policy.
  - HTTP 422 (the address belongs to another customer) or 404 (the customer is gone): log an error and `dropProfileSync`.
  - Attempts at or above `NODE_OUTBOX_MAX_ATTEMPTS`: log an error and drop.
  - Otherwise: log a warning and `rescheduleProfileSync` using `outboxBackoffMs(attempts)`.

## Relationships
- `../repository`: owns the persistence calls (`requestProfileSync`, `claimDueProfileSync`, `finishProfileSync`, `dropProfileSync`, `rescheduleProfileSync`, `findCustomer`).
- `../client`: supplies `updateCustomer` and `ZammadRequestError`, whose `status` drives the failure policy.
- `../config`: `zammadEnabled()` gates both the subscriber and the sweep.
- `../model`: supplies the `ZammadProfileSyncDocument` row type.
- `@modules/users` (`src/modules/users/index.ts`): provides `userService`, used to load the account's current email.
- `@kernel/events`: the `DomainEventMap['user.profile_changed']` type for the subscriber.
- `@kernel/outbox` and `@kernel/config`: `outboxBackoffMs` and `outboxConfig().NODE_OUTBOX_MAX_ATTEMPTS` reuse the outbox's retry timing and attempt cap.
- `@infrastructure/adapters/logger`: logs drops and retries.

## Notes
- Failures are handled in `failed` and do not propagate out of `syncOne`.
- Dropped 422 and 404 cases are not retried. A code comment says staff move the tickets by hand, as described in a guide entry.
- Rows are processed sequentially, not in parallel.
- Related docs: `docs/modules/zammad.md#profile-sync`.
