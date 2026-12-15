---
source: src/modules/notifications/services/inbox.ts
source_sha256: f8958879d2528fd326f981db71f725f4188536c831800e0fc7236427d977e163
context_sha256: 4ac60d2b935d6f82086e788d0b57d88f4bfe31f3bb2f09d5646500ed04323cd4
generated_at: 2026-12-14T13:09:10.489646+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/services/inbox.ts

## Purpose
The notifications inbox service: it writes, reads, deletes and erases notifications. Every change is also published to the owner's open streams, so a second tab stays in sync with the first.

## Key elements
- `notificationsList(userId)`: the user's own messages, newest first. Used by the data export and the tests.
- `notificationsListStaffNotices(userId)`: work notices as the data export shows them. It returns only `code`, `createdAt` and an optional `readAt`, never `params`.
- `notificationsListVisible(caller)`: the caller's own messages plus the work notices of their tenant that they currently hold the permission sets for, merged and sorted newest first.
- `notificationGet(caller, id)`: returns one notification. It returns 404 if the id is unknown, belongs to someone else, or is a work notice the caller no longer holds the sets for.
- `notificationsCreate(rows)`: bulk-inserts notifications. It publishes a `CREATED` event for each, then trims each affected owner to the cap, one owner at a time.
- `notificationsCreateStaffOnce(row)`: inserts a work notice once, deduplicated by its key. It publishes and trims on a first write and returns `true`. A repeat returns `false`, so the caller mails only the first time.
- `notificationsWriteSummary(summary, now)`: upserts a per-recipient summary row, with the expiry computed from `NODE_NOTIFICATIONS_STAFF_TTL_DAYS`. It returns a `SummaryOutcome` (`'appeared' | 'grew' | 'unchanged'`).
- `notificationsClearSummary(code)`: deletes every recipient's summary row for a code and publishes `DELETED` to each owner.
- `notificationDelete(userId, id)`: deletes one owned notification. It returns 404 if there is no match, otherwise 200 and a `DELETED` event.
- `notificationsDismissAll(userId, audience?)`: empties the whole inbox or one audience of it. It always succeeds.
- `notificationsReadAll(userId)`: marks all notifications read as of now and publishes a `READ` event.
- `notificationsDeleteByUserId(userId, session)`: the `personalData.erase` hook for hard account deletion. It runs inside the caller's transaction.
- `visibleTo` and `trimInbox` are private helpers, and `countOf` reads the summary count.

## Relationships
- **`../repository`**: all persistence goes through `notificationRepository`. The row types `NewNotification` and `NewStaffNotification` come from here.
- **`./stream`**: `publishToUser` pushes `CREATED`, `DELETED` and `READ` events on `NOTIFICATIONS_CHANNELS`.
- **`../presenter`**: `presentNotification` and `presentNotifications` shape rows for output.
- **`../config`**: `notificationsConfig()` supplies the per-user caps (`NODE_NOTIFICATIONS_MAX_PER_USER`, `NODE_NOTIFICATIONS_STAFF_MAX_PER_USER`) and the staff TTL in days.
- **`../staff-routing`**: `callerHoldsAnySet` decides whether a caller may see a work notice.
- **`../model`**: supplies the `NotificationDocument` type.
- **`@infrastructure/http/response`**: `generateSuccess` and `generateReject` build the response objects.
- **`@infrastructure/i18n`**: the `t` function provides the translated 404 message.
- **`@domain-primitives/time`**: `DAY_MS` is used for the summary expiry.
- **`@types`**: `Caller`, `Notification`, `NotificationAudience`, `StaffNoticeExport` and `NOTIFICATIONS_CHANNELS`.

## Notes
- **404 hides existence.** `notificationGet` and `notificationDelete` return the same 404 for unknown and foreign ids, so a probe cannot tell them apart.
- **Role loss without a write.** Work-notice visibility is checked at read time against the caller's current permission sets and tenant. Losing a role hides the notices without any database write.
- **Cap after insert.** `trimInbox` runs after the insert, so the inbox can briefly exceed the cap. It deletes everything past the newest N for that audience (`own` or `staff`) and publishes the removed ids.
- **Summary push.**
  - A summary that appeared or grew is unread again and pushed as a delete of the old row followed by a create, so a tab holds one copy.
  - A count that stays the same or falls is updated quietly, with no push and no trim.
  - Callers mail the digest only for `appeared` or `grew`.
- **Filtered dismiss.** `notificationsDismissAll` with an audience publishes the removed ids with `all: false`. `all: true` would also wipe the other audience's items on other tabs.
- **Erasure and transactions.** `notificationsDeleteByUserId` runs inside the caller's hard-delete transaction, so a throw aborts that transaction. It does not publish to streams.
- **Sequential trims.** Owners are trimmed one after another, not in parallel, because a bulk delete can name thousands of users.
