---
source: src/modules/shop-tasks/tests/integration/outcome-unknown.test.ts
source_sha256: ef682561e15e4c12d2ad43af517f336175952941d443af6c385cad274cdea98e
context_sha256: 5ee8643b62f33eb483b52772bb40346bd95f15aa1a6c77d79b54d1889605d96f
generated_at: 2026-12-14T14:12:30.659495+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/tests/integration/outcome-unknown.test.ts

## Purpose
Integration test, driven over real HTTP, for "do-not-retry" writes whose first attempt committed but never recorded completion (a crash between the commit and the idempotency done-mark). On a retry with the same `Idempotency-Key`, the write must not run again, the client must get a 409 `IDEMPOTENCY_OUTCOME_UNKNOWN`, staff must be notified once (bell notification plus mail) with the subject named, and later retries must replay the stored answer. It has one case per do-not-retry operation, so a new operation without a notice mapping fails here.

## Key elements
- `mockEnqueueEmail`: a Jest mock of `enqueueEmail` from the mailer. Assertions are made against the mail queue, not the mail copy.
- `recipient()`: creates an admin with an authenticator app enabled, who is the one to be told.
- `bellOf(userId)`: lists the user's visible notifications through `notificationsService.listVisible` and keeps only code `shop-tasks.staff.outcome-unknown`.
- `noticeMailRecipients()`: returns the sorted `to` addresses of enqueued `notifications.staff-notice` mails whose subject starts with "Check the result". It ignores other staff mails, such as a refund's own.
- `crashAfterCommit(key)`: writes directly to the raw `idempotencyRecordModel` collection. It resets the record to `in_flight`, backdates `createdAt` and `updatedAt` by an hour, and unsets the stored response fields. It bypasses the model so the timestamps are not restamped.
- `codeOf(response)`: extracts `errors[0].code` from a response body.
- `Case` interface: `operation`, optional `variant`, and `arrange()`. `arrange()` returns `send(key)`, `subjectName`, `subjectId` and `effect()`, which reads the side effect that must be unchanged after the retry.
- `stockCase(verb, inCapitals)`: builds a case for `receive` or `adjust` on `/inventory/levels/:id/:verb`. It can type the product id in upper case.
- `CASES`: `refund` (pay, confirm, then `POST /payments/:id/refunds`), `ship` (`POST /delivery/fulfillment-orders/:id/shipments`), `receive-stock`, `adjust-stock`, and `receive-stock` with a capitalised path.
- `describe.each(CASES)`: a single test per case with these steps:
  1. Send the write and expect a status below 300.
  2. Wait until the ledger record is `done`, then call `crashAfterCommit`.
  3. Retry and expect 409 `IDEMPOTENCY_OUTCOME_UNKNOWN` with no `retry-after` header.
  4. Check that the effect is unchanged.
  5. Wait for at least 2 notice mails. Check that the recipient is mailed, that there are no duplicate addresses, and that the bell has exactly one `error`-severity notice whose params are `operation`, `subjectId` and `subjectName`.
  6. Send the same key again and expect 409 with `idempotent-replayed: true`. Check that the effect, the bell count and the mail list are all unchanged.

## Relationships
- `@infrastructure/adapters/mailer`: `enqueueEmail` is mocked to capture staff-notice mail.
- `@infrastructure/http/middlewares/idempotency-model`: `idempotencyRecordModel` is read (`exists` with state `done`) and rewritten to simulate the crash.
- `@modules/notifications` (`src/modules/notifications/index.ts`): `notificationsService` is imported from it and used in `bellOf` to read the in-app notices.
- `@kernel/permissions` (`callerInScope`), `@kernel/access/tenant` (`DEPLOYMENT_TENANT_ID`) and `@tests/callers` (`asRole`): these build the tenant-scoped admin caller for `bellOf`.
- `@tests/setup-test-db`, `@tests/http` (`api`, `authenticateAs`) and `@tests/eventually`: these provide the test database, the HTTP client with bearer auth, and polling for asynchronous effects.
- Factories from `users`, `products` (`createProduct`, `countersOf`), `orders` (`createOrder`, `toOrderItem`) and `delivery` (`fulfillmentOrdersOf`), plus `OrderStatus` from `@types`, build the subjects.

## Notes
- The first attempt's idempotency record is written after the response is sent, so the test polls for `done` before simulating the crash.
- Mail is sent after the in-app notice and to several recipients, so the test waits for at least 2 mails rather than the first.
- The capitalised-path case asserts that the spelled id differs from the stored id. The notice must still name the stored id.
- The refund case's mail filter exists because refunds produce their own staff mails.
