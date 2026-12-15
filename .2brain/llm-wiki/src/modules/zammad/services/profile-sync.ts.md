---
source: src/modules/zammad/services/profile-sync.ts
generated_at: 2026-12-14T15:09:57.203275+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/services/profile-sync.ts

## Purpose
Keeps a Zammad customer's email address current when the mapped account's email changes. A `user.profile_changed` subscriber records one pending-sync row per account. A scheduled sweep later reads the account's *current* email and overwrites the Zammad customer's address with it. A burst of changes therefore becomes one call, and a stale event can't write stale data, because events carry field names and not values. Only the email is sent.

## Key elements
- `onProfileChanged(event)` — event subscriber. When Zammad is enabled and `event.changed` includes `'email'`, it looks up the account's customer mapping with `findCustomer`. If a mapping exists, it calls `requestProfileSync(userId)`. Otherwise it does nothing.
- `sweepProfiles()` — the scheduled pass. It returns `0` when `zammadEnabled()` is false (the URL is unset). Otherwise it runs `drain(PASS_LIMIT)` and returns how many rows were handled.
- `drain(remaining)` (internal) — claims due rows one at a time with `claimDueProfileSync`, syncs each with `syncOne`, and stops when no row is due or `remaining` reaches 0.
- `syncOne(row)` (internal) — loads the user (`userService.getById`) and the customer mapping together. If both exist, it calls `updateCustomer(mapping.zammadUserId, user.email)` and then `finishProfileSync`. If the user is erased or the mapping is missing, it drops the row. Any error goes to `failed`.
- `failed(row, error)` (internal) — error handling:
  - A `ZammadRequestError` with status 422 (the address belongs to another customer) or 404 (the customer is gone) is logged as an error, and the row is dropped.
  - Otherwise, once `row.attempts + 1` reaches `NODE_OUTBOX_MAX_ATTEMPTS`, the row is logged and dropped.
  - Otherwise the row is rescheduled at `Date.now() + outboxBackoffMs(attempts)`.
- `PASS_LIMIT` — 100 accounts per pass.

## Relationships
- `../repository` — all row persistence: `requestProfileSync`, `claimDueProfileSync`, `finishProfileSync`, `dropProfileSync`, `rescheduleProfileSync`, plus `findCustomer` for the account-to-customer mapping.
- `../client` — `updateCustomer` makes the Zammad call. `ZammadRequestError` supplies the HTTP status that `failed` checks.
- `../config` — `zammadEnabled()` gates both the subscriber and the sweep.
- `../model` — `ZammadProfileSyncDocument` is the row type.
- `@kernel/events` — `DomainEventMap['user.profile_changed']` types the event.
- `@kernel/outbox` and `@kernel/config` — `outboxBackoffMs` and `outboxConfig().NODE_OUTBOX_MAX_ATTEMPTS` provide the retry timing and cap, reused from the outbox.
- `@modules/users` — `userService` is imported from here, and `userService.getById` supplies the current email.
- `@infrastructure/adapters/logger` — error and warning logs.

## Notes
- Rows dropped on 422/404 are not retried. The source comment says staff move the tickets by hand and refers to a guide entry.
- Rows are processed sequentially (recursive `drain`), not in parallel.
- The sync always uses the user's email as read at sweep time, never a value from the event.
- Further documentation is referenced at `docs/modules/zammad.md#profile-sync`.
