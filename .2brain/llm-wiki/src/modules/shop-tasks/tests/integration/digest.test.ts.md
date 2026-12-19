---
source: src/modules/shop-tasks/tests/integration/digest.test.ts
source_sha256: 54805f9cb3826f099436d735f3114fbe45f4fda7185b44085d988f87660707cb
context_sha256: b35e859e3873947e591ef8781d2f3af5efe5c77c9f564a530712a82cf76ad391
generated_at: 2026-12-19T12:10:58.349150+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/tests/integration/digest.test.ts

## Purpose
Integration test for the staff digest job (`runStaffDigest('daily')`). It registers the real modules, creates real orders, returns and shipments in the test DB, and checks what lands in each staff member's notification bell and in the (mocked) mail queue. It covers who gets which summary, idempotent re-runs, row removal when a count reaches zero, and mailing only the overdue summaries.

## Key elements
- **`jest.mock('@infrastructure/adapters/mailer')`**: replaces `enqueueEmail` with a mock, so tests assert on the queued mail, not the rendered copy. `mockEnqueueEmail` is reset in `beforeEach`.
- **`setupTestDb()`**: gives the suite a test database.
- **`beforeEach` / `afterEach`**: reset domain events, call `registerModules(enabledModules)`, and run `jest.restoreAllMocks()`, which undoes the `listAttention` spy.
- **`staff(role, email, locale)`**: creates a user with the given role and an authenticator app enabled.
- **`summariesOf(role, userId)`**: reads the member's bell through `notificationsService.listVisible` and returns sorted `[code, count]` pairs.
- **`unshippedWorkOf`**: returns the `work` path on the `shop-tasks.staff.unshipped` row.
- **`digestMails()`**: filters mock calls to the `shop-tasks.staff-digest` template.
- **`paidAndWaiting(days, extras)`**: creates a paid order and backdates its paid time by `days`. It can also soft-delete the order.
- **Test cases** (`describe('the daily digest')`):
  - Only the shipping desk is told about waiting paid orders, bell only.
  - Soft-deleted orders are not counted.
  - The overdue summary is mailed once, in the reader's locale, and not again on a second run. The bell's `work` path (`sales/orders?fulfillmentStatus=awaiting_shipment`) matches the mail link.
  - A count that grew is mailed again, and the existing row is rewritten.
  - A count that fell updates the row without a new mail and without marking it unread.
  - The stale-refunds summary is mailed, while low-stock stays bell-only.
  - A count of zero removes the row.
  - Transfers-due is bell-only.
  - Undelivered parcels, and tracked parcels still missing a tracking code, are counted. The remaining cases are cut off in the source shown here and are not described.

## Relationships
- **`@infrastructure/adapters/mailer`**: mocked; the mail assertions run against `enqueueEmail` calls.
- **`@kernel/registry`, `@kernel/events`, `modules.ts` (`enabledModules`)**: modules are registered per test and domain events are reset around each one.
- **`@kernel/permissions`, `@kernel/access/tenant`**: `callerInScope` with `DEPLOYMENT_TENANT_ID` builds the caller that reads the bell.
- **`@modules/notifications`**: `notificationsService` lists and marks read the digest rows.
- **`@modules/payments`**: the payments module's `paymentService` is imported, and its `listAttention` is spied on to fake a stale refund.
- **`@modules/inventory`**: the inventory module's `inventoryService` is imported, and its `listLevels({ lowOnly: true })` confirms the low-stock precondition.
- **`@modules/orders/tests/factories`, `@modules/delivery/tests/factories`**: build orders, force their status, ship them and backdate shipments.
- **`@domain-primitives/time`**: `DAY_MS` is used to backdate payment times.
- It also uses the users, products and returns test factories and the `../../services/digest` code under test. Neither is in the neighbor list.

## Notes
- Tests call `runStaffDigest` directly, the way the job does. They do not go through HTTP.
- Staff users need `authenticatorEnabledAt` set, or they are not treated as able to act.
- `jest.restoreAllMocks()` in `afterEach` is required because the stale-refunds case replaces `listAttention`.
- Multi-user cases rely on the module-level `buyers` counter to keep buyer emails and usernames unique.
