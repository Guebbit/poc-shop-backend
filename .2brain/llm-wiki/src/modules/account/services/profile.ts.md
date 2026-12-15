---
source: src/modules/account/services/profile.ts
source_sha256: dc0e3917e0933cbf48ccb892bb46b9b613564cd41c6280097baeea01f41e7b29
context_sha256: 9f30491479c0a4b8709c194feb620abab0b7ba5623982bb6d2085607bfb515eb
generated_at: 2026-12-14T11:39:51.578569+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/profile.ts

## Purpose
Service layer for the profile a person edits about themselves (`PUT`/`PATCH /account`). It reads the caller's own profile and applies validated profile-field updates, emitting analytics, audit records and an outbox event where relevant. Email changes (`./email-change`) and password changes (`./password`) are handled elsewhere.

## Key elements
- `getOwnProfile(userId, context)`: emits a `USER_PROFILE_VIEWED` analytics event, then returns `accountUserService.findByIdWithPendingEmail(userId)`, mapping a null result to `undefined`.
- `updateProfile(userId, changes, context)`: the main export. It runs inside `withOwnAccount`, which loads the caller's account with credentials included. It captures audit metadata via `userAuditChanges`, then calls `writeProfile`. On success it records an `AUTH_PROFILE_UPDATED` audit entry. Database errors become a rejection through `rejectDatabaseEnvelope('auth', error)`. A successful result is wrapped with `generateSuccess(data, 200)`.
- `writeProfile` (module-private): persists the fields through `accountUserService.updateOwnProfile`. If the call withdraws analytics consent, it passes a callback that enqueues an `ACCOUNT_ANALYTICS_CONSENT_WITHDRAWN` outbox event in the same session. After a successful save it calls `nudgeOutbox()`.
- `ProfileFields` (module-private type): optional `username`, `locale`, `phone`, `website` and `analyticsConsent`, taken from `UpdateAccountRequest`. It also has server-produced `imageUrl` (`string | null`, where `null` removes the image), `thumbnailUrl` and `pendingImageKey`.

## Relationships
- **`@modules/users/friends/account`**: `accountUserService` does the data access (`findByIdWithPendingEmail`, `updateOwnProfile`, `userAuditChanges`). `UserDocument` comes from `@modules/users`.
- **`./caller`**: `withOwnAccount` loads the user document for the caller.
- **`../analytics`, `../audit`, `../events`**: supply the event name, audit action and consent-withdrawn outbox event constants.
- **`@infrastructure/observability/analytics` and `.../audit`**: `emitAnalyticsEvent`, `buildAnalyticsBase` and `recordAudit`.
- **`@kernel/outbox`**: `enqueueOutboxEvent` and `nudgeOutbox`.
- **`@infrastructure/http/response` and `.../errors`**: success and reject envelopes, and database-error mapping.
- **`@types`**: `CallerContext` and `UpdateAccountRequest`.
- **`src/modules/account/services/index.ts`** is a graph neighbor, so it likely re-exports this module.

## Notes
- `getOwnProfile` uses `findByIdWithPendingEmail` rather than `getById`. `getById` is shared with the admin `get-user.ts` lookup, which shouldn't see a pending email change, and `pendingEmail` is otherwise `select: false`. Emitting the view event inside `getById` would also count admin lookups as the user's own views.
- A consent withdrawal means `analyticsConsent === false` while the stored value is not already `false`. This is evaluated before the write assigns onto the document. A first `false` counts as a withdrawal. `false → false` does not.
- The outbox row is written in the same transaction as the save, so it exists only if the withdrawal was saved. `nudgeOutbox` runs only on success.
- Audit metadata is computed before the write mutates the document.
- The update is deliberately narrower than the admin `userService.updateById`. It excludes `admin`, `active`, `password` and `email`.
- Input shape is validated once at the edge (`update-account.ts`) and is not re-parsed here. Image fields are server-decided, never taken from a client string.
- Failures from `writeProfile` or `updateProfile` come back as `ResponseReject` values. Only exceptions are mapped by `rejectDatabaseEnvelope`.
