---
source: src/modules/users/services/activation.ts
source_sha256: e0595a03c3ee22e388b7f0a272de5be2f1701cb47720e6185504b5ee4d9deb8b
context_sha256: 39f2ef8aa4f0976e3ba5555ceb00a109aae63af19c9d4a806d56ecd0b0bd0420
generated_at: 2026-12-19T12:23:02.648287+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/activation.ts

## Purpose
Implements switching a user account on or off via `activate` and `deactivate`. Deactivation acts as a ban: it ends every session the account holds in the same save, so old tokens can't work again once the account is reactivated. It also announces `user.deactivated`. Each function returns 409 on a repeat rather than reporting success twice.

## Key elements
- **`activate(id, context)`**
  - Runs inside `withClearedAccount`.
  - Rejects with 409 `USER_ALREADY_ACTIVE` if the user is already active. A missing `active` value counts as active.
  - Otherwise sets `active = true`, saves the user, and records an `ADMIN_USER_UNBANNED` audit entry.
  - Returns 200 with the saved user.
  - Sessions ended by an earlier deactivation stay ended, so the owner must log in again.
- **`deactivate(id, context)`**
  - Runs inside `withClearedAccount`.
  - Rejects with 409 `USER_ALREADY_INACTIVE` if the account is already deactivated.
  - Otherwise sets `active = false` and calls `markSessionsEnded(user)`.
  - Saves inside `withTransaction`, using `announceWithin` to write a `USER_DEACTIVATED` outbox event in the same transaction. The payload is `{ userId }` and the aggregate id is the user's id.
  - After the commit, it calls `nudgeOutbox()`, records an `ADMIN_USER_BANNED` audit entry, and emits a `USER_DEACTIVATED` analytics event.
  - Returns 200 with the saved user.
- Both functions return `Promise<ResponseSuccess<UserDocument> | ResponseReject>`. The documented rejections are 404 for an unknown user and 403 `ROLE_MANAGEMENT_REQUIRED` for a staff account the caller may not manage.

## Relationships
- **`src/modules/users/services/cleared-account.ts`**: `withClearedAccount` wraps both operations. The doc comments say it handles the 404 and 403 outcomes and judges the caller against the account.
- **`src/modules/users/services/credentials.ts`**: `markSessionsEnded` ends the user's sessions during deactivation.
- **`src/modules/users/repository.ts`**: `userRepository` persists the change. Deactivation also passes the transaction session to its save.
- **`src/modules/users/model.ts`**: provides the `UserDocument` type.
- **`src/modules/users/events.ts`**: provides the `USER_DEACTIVATED` event name.
- **`src/modules/users/audit.ts`**: provides `usersAuditActions`, using `ADMIN_USER_BANNED` and `ADMIN_USER_UNBANNED`.
- **`src/modules/users/analytics.ts`**: provides `usersAnalyticsEvents`, whose `USER_DEACTIVATED` entry is used for the analytics event.
- **`src/kernel/outbox.ts`**: provides `announceWithin` and `nudgeOutbox`.
- **`src/infrastructure/runtime/database.ts`**: provides `withTransaction`.
- **`src/infrastructure/observability/audit.ts`**: provides `recordAudit`.
- **`src/infrastructure/observability/analytics/index.ts`**: provides `emitAnalyticsEvent` and `buildAnalyticsBase`.
- **`src/infrastructure/http/response.ts`**: provides `generateSuccess`, `generateReject`, and the response types.
- **`src/infrastructure/i18n/index.ts`**: `t()` supplies the already-active and already-inactive rejection messages.

## Notes
- Only `deactivate` is transactional and emits an outbox event. `activate` is a plain save with an audit entry and no event.
- `nudgeOutbox()` is deliberately called after the commit, never inside it, because the outbox relay reads what the transaction wrote.
- Audit and analytics calls are made after the save and are not awaited.
- The analytics event uses `buildAnalyticsBase(context)` with no target id, following the convention in `create.ts`.
- The module doc links to `docs/modules/users.md#activating-and-deactivating`.
