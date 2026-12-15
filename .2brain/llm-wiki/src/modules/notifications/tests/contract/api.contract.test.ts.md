---
source: src/modules/notifications/tests/contract/api.contract.test.ts
source_sha256: 8700eff6f7df3a5b6d06ae9555ef86f1d3aec5e63ba6019f9dba08877593e32b
context_sha256: db2fe21bf6034b738cb62dba0d5c735396b4afad978322c69abcf6d625e8dd52
generated_at: 2026-12-14T13:10:24.924180+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/tests/contract/api.contract.test.ts

## Purpose
HTTP-level contract tests for the `/notifications` routes. Each route answers either the inbox shape or a 204 with no body, and these tests make sure every contract branch, including the refusals (401, 404, 422), is reached over HTTP. Ownership and cap rules are covered in the integration suite, not here.

## Key elements
- `setupTestDb()` is called at module level to provision the test database.
- `MALFORMED_ID` is `'not-an-object-id'`. Id routes answer it the same way as an unknown id (404).
- `GET /notifications` covers an empty inbox, a read plus an unread item, and every variant of the notification union with its own params.
- `GET /notifications` for work notices:
  - A member holding the required sets sees both staff variants. Each item has `audience: 'staff'`, and the response never exposes the set names, such as `TaskManagement`.
  - A caller who no longer holds the sets gets an empty list and a 404 on the single-item read.
- `POST /notifications/read-all` returns 204 and sets `readAt` on the caller's notifications.
- `DELETE /notifications` returns 204 and empties the inbox.
- `DELETE /notifications?audience=` removes only the given audience (`own`), leaving `staff` rows in place. An unknown value such as `everyone` gets 422. Counts are checked directly through `notificationModel`.
- `GET /notifications/{id}`:
  - Reading your own notification returns 200.
  - Someone else's notification returns 404, never 403.
  - An unknown or malformed id returns 404.
- `DELETE /notifications/{id}` returns 204 for your own notification and 404 for someone else's or a missing one.
- `GET /notifications/stream`:
  - With a session cookie it returns 200 with `text/event-stream`. It carries a `notifications.created` event with the new notification's `code`.
  - Without a session it returns 401.

## Relationships
- `tests/support/http.ts` provides `api()` (the HTTP client) and `authenticateAs('user' | 'admin')`, which returns the bearer token and user.
- `tests/support/contract.ts` is imported for its side effects (`@tests/contract`) and registers the contract checking.
- `tests/support/setup-test-db.ts` supplies `setupTestDb`.
- `tests/support/notification-stream.ts` supplies `sessionCookie` and `untilEvent`, which reads the SSE stream only up to the awaited event.
- `tests/support/ids.ts` supplies `MISSING_ID`, a well-formed id that matches no document.
- `src/modules/notifications/tests/factories.ts` provides `createNotification`, and `src/modules/users/tests/factories.ts` provides `createUser` (used to create another user's data).
- `src/modules/notifications/model.ts` provides `notificationModel`, used for direct count assertions.
- `src/modules/notifications/services/index.ts` provides `notificationsService`, whose `create` method is called to trigger the event during the stream test.
- `src/kernel/access/tenant.ts` provides `DEPLOYMENT_TENANT_ID`, used in the `staff` option of work-notice fixtures.

## Notes
- The stream is endless, so the test uses `.buffer(true)` with a custom `.parse(untilEvent(...))`. It reads only the frame it needs, and the notification is created from inside that callback.
- The stream endpoint authenticates with a session cookie (`sessionCookie`), while the other routes use a bearer token.
- The stream test calls `sessionCookie` with its own email and username, `sse@example.com` and `sse`.
