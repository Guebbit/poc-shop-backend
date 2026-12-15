---
source: src/modules/users/services/activation.ts
source_sha256: e0595a03c3ee22e388b7f0a272de5be2f1701cb47720e6185504b5ee4d9deb8b
context_sha256: 39f2ef8aa4f0976e3ba5555ceb00a109aae63af19c9d4a806d56ecd0b0bd0420
generated_at: 2026-12-14T14:38:35.984175+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/activation.ts

## Purpose

Implements switching a user account on or off: `activate` and `deactivate`. Deactivation currently acts as a ban, so it also ends every session the account holds in the same save and announces a `USER_DEACTIVATED` event. Without that, the `active` flag alone would let old tokens work again as soon as the account was reactivated. Each function refuses a repeat with a 409 instead of reporting success twice.

## Key elements

- `activate(id, context)`: Sets `active = true` and saves through the user repository's `save`. Records an `ADMIN_USER_UNBANNED` audit entry and returns the saved user with 200. It rejects with 409 `USER_ALREADY_ACTIVE` if the user is already active. Sessions that were ended stay ended, so the owner must log in again.
- `deactivate(id, context)`: Rejects with 409 `USER_ALREADY_INACTIVE` if the user is already inactive. Otherwise it sets `active = false` and calls `markSessionsEnded(user)`. In one `withTransaction`, it saves the user and queues a `USER_DEACTIVATED` outbox event (payload `{ userId }`, aggregate id = the user's id) via `announceWithin`. After the commit it calls `nudgeOutbox()`, records an `ADMIN_USER_BANNED` audit entry and emits a `USER_DEACTIVATED` analytics event. It returns the saved user with 200.
- Both return `Promise<ResponseSuccess<UserDocument> | ResponseReject>`. Failures are 404 when the user is missing, 403 `ROLE_MANAGEMENT_REQUIRED` for a staff account the caller may not manage, and the 409s above.

## Relationships

- `src/modules/users/services/cleared-account.ts` (`withClearedAccount`): Wraps both functions. It takes the id and caller context and passes the loaded user to the callback. The 404 and 403 outcomes listed in the JSDoc come from this wrapper.
- `src/modules/users/services/credentials.ts` (`markSessionsEnded`): Used by `deactivate` to end the user's sessions before saving.
- `src/modules/users/repository.ts` (`userRepository`): Its `save` persists the user. `deactivate` passes the transaction session.
- `src/modules/users/model.ts`: Provides the `UserDocument` type.
- `src/kernel/outbox.ts` (`announceWithin`, `nudgeOutbox`): Writes the deactivation event in the same transaction as the save, then wakes the relay.
- `src/infrastructure/runtime/database.ts` (`withTransaction`): Supplies the transaction session.
- `src/modules/users/events.ts` (`USER_DEACTIVATED`): The event name.
- `src/modules/users/audit.ts` (`usersAuditActions`) with `src/infrastructure/observability/audit.ts` (`recordAudit`): Record the ban and unban audit entries.
- `src/modules/users/analytics.ts` (`usersAnalyticsEvents`) with `src/infrastructure/observability/analytics/index.ts` (`emitAnalyticsEvent`, `buildAnalyticsBase`): Emit the deactivation analytics event.
- `src/infrastructure/http/response.ts` (`generateSuccess`, `generateReject`): Build the response envelopes.
- `src/infrastructure/i18n/index.ts` (`t`): Provides the already-active and already-inactive messages.
- `src/infrastructure/i18n/context.ts` and `src/modules/users/services/index.ts` are graph neighbors but are not imported here.

## Notes

- The outbox nudge runs after the commit, never inside it, because the relay reads what the transaction wrote.
- Only `deactivate` is transactional and emits an outbox event and analytics. `activate` does a plain save, records only an audit entry, and announces no event.
- The analytics event is built with `buildAnalyticsBase(context)` and has no target id. The inline comment points to `create.ts` for the reason.
- A missing `active` field is treated as active (`user.active ?? true`).
- Audit and analytics are recorded after the save and are not part of the transaction.
- The file header links to `docs/modules/users.md#activating-and-deactivating`.
