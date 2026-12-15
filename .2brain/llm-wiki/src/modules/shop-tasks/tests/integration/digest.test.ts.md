---
source: src/modules/shop-tasks/tests/integration/digest.test.ts
source_sha256: d29bc143d7e5a3a1a54b05d5addd509a3b0627cd774b33ec456e5be2f84d4858
context_sha256: b35e859e3873947e591ef8781d2f3af5efe5c77c9f564a530712a82cf76ad391
generated_at: 2026-12-14T14:12:11.206028+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/tests/integration/digest.test.ts

## Purpose
Integration test for the staff digest (`runStaffDigest('daily')`), run the way the job runs it. Real modules are registered and orders, returns and shipments live in the test database, with the notifications bell and the mail queue at the other end. It checks which staff role gets which summary, that re-runs don't write or mail duplicates, that a count of zero removes the row, and that only overdue summaries are mailed.

## Key elements
- `mockEnqueueEmail`: a Jest mock of `enqueueEmail` from the mailer adapter. The tests assert on what was queued, not on the mail copy.
- `beforeEach` / `afterEach`: reset the mock, call `resetDomainEvents()`, and call `registerModules(enabledModules)`. After each test they call `jest.restoreAllMocks()`, which undoes the `listAttention` spy.
- `staff(role, email, locale)`: creates a user with the given role and an authenticator app enabled.
- `summariesOf(role, userId)`: reads the member's bell through `notificationsService.listVisible`, using a tenant-scoped caller. It returns sorted `[code, count]` pairs.
- `unshippedWorkOf`: returns the `work` path on the `shop-tasks.staff.unshipped` bell row.
- `digestMails()`: filters mock calls to the `shop-tasks.staff-digest` template.
- `paidAndWaiting(days, extras)`: creates a buyer, a product and a paid order. It backdates the payment by `days` days and can optionally soft-delete the order.
- `describe('the daily digest')` cases:
  - unshipped paid orders go to the warehouse only, and deleted orders are not counted;
  - the overdue summary is mailed once, in the reader's locale, and not again on a second run;
  - a count that grew is mailed again and updates one row;
  - a count that fell updates the row with no new mail, and the row stays read;
  - stale-refunds is mailed while low-stock stays bell-only;
  - the row is removed when the count reaches zero;
  - transfers-due is bell-only, with no mail;
  - counts for undelivered parcels, parcels awaiting tracking, and return requests or withdrawals left undecided.
- The visible text ends partway through the last case, so later cases are not covered here.

## Relationships
- Mocks `@infrastructure/adapters/mailer` (`enqueueEmail`) to capture the mail queue.
- Uses `@kernel/registry` (`registerModules`) with `enabledModules` from `src/modules.ts`, and `@kernel/events` (`resetDomainEvents`) for a clean state per test.
- Builds permission-scoped callers with `callerInScope` from `@kernel/permissions` and `DEPLOYMENT_TENANT_ID` from `@kernel/access/tenant`.
- Uses `DAY_MS` from `@domain-primitives/time` to backdate payments.
- Seeds data with the order factories (`createOrder`, `markOrderPaidAt`, `forceOrderStatus`) and the delivery factories (`carryOrderTo`, `shipEverything`, `backdateShipments`). It also uses the user, product and returns factories.
- Reads results through `notificationsService` from the notifications module.
- Imports the inventory and payments modules (`inventoryService`, `paymentService`). The stale-refunds case spies on the payments service to fake a stale refund, and the low-stock case checks the inventory service for its precondition.

## Notes
- Because the payments attention listing is stubbed with `asStub`, the stale-refunds case does not use real payment data.
- Orders are created through factories and then backdated or forced into a status directly, so the cases do not depend on real elapsed time.
