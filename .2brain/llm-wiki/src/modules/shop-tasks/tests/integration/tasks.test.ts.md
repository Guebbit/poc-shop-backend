---
source: src/modules/shop-tasks/tests/integration/tasks.test.ts
source_sha256: 69ee700a70916e0f4a4c9dcb3de6019c8e95aca48e33893aef4237019d5a0d8f
context_sha256: 91f2427780daa4536c88d72ebcfbb35b7f6e45f2338c9904b7c4790024bb6ac4
generated_at: 2026-12-14T14:13:02.536945+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/tests/integration/tasks.test.ts

## Purpose
Integration test that drives the shop's to-do (task) system the way production does. It registers the real modules, emits payment, inventory and delivery domain events with an outbox-style `eventId`, reads the resulting tasks back from storage, and checks the staff-facing notification and mail. It pins which events open and clear each task kind, which screen each alert opens, who is told, and how far the delay rule reaches. The task engine's own rules (dedup, replays, staff closing first) are tested elsewhere, in `tasks`.

## Key elements
- **Setup**: `setupTestDb()`, plus a `beforeEach` that resets the `enqueueEmail` mock and sets `NODE_SUPPORT_EMAIL` and `NODE_LEGAL_COUNTRY: 'IT'`. It also calls `resetDomainEvents()` and `registerModules(enabledModules)`. `afterEach` resets events and restores mocks.
- **Mailer mock**: `@infrastructure/adapters/mailer` is replaced with a mocked `enqueueEmail` (`mockEnqueueEmail`), so cases assert which mail was enqueued rather than sending any.
- **Fixtures**: `PAYMENT`, `ORDER` and `RETURN` ObjectId strings. Event payloads are `MISMATCH_PAYLOAD`, `REFUND`, `REVERSAL`, `UNRECORDED`, `SHORT`, `DISPUTE` and `DELAY`.
- **Helpers**:
  - `nextEventId()` hands out `event-N` ids.
  - `allTasks` is an alias of `findAllTasks`.
  - `onlyTask()` asserts exactly one task exists and returns it.
  - `standing(open)` spies on `paymentService.disputeStanding` to simulate whether a dispute is open.
- **`OPENERS` table**: maps each event to the task kind it opens, its route set and its work screen:
  - `payment.refund_owed_by_hand`, `payment.refund_failed` (final) and `payment.refund_reversed` open `manual_refund_owed`, `refund_refused` and `refund_reversed`. All use `PaymentRefunding` and `sales/payments?tab=attention`.
  - `payment.amount_mismatch` opens `amount_mismatch` via `AuditDisplay`, at `sales/payments`.
  - `payment.refund_unrecorded` opens `refund_unrecorded` via `PaymentRefunding`.
  - `payment.return_refund_short` opens `return_refund_short` via `ReturnReceiving`, at `returns/<id>`.
  - `payment.dispute_opened` opens `dispute` via `PaymentRefunding`.
  - `inventory.hold_orphaned` opens `paid_without_hold` via `InventoryManagement`, at `orders/<id>`.
  - `fulfillment_order.delayed` (US) opens `consent_due` via `OrderEditing`.
- **Test groups**:
  - `what opens a task` checks that each opener creates one `new` task with `source: 'system'`, an `openKey` and a `dueAt`.
  - Further cases check the mismatch message text (expected/received figures) and its payment link.
  - Due dates: a dispute is due at the provider's `evidenceDueBy`, a consent reminder at agreed + 30 days, and a repeat event keeps the earlier due date.
  - Several cases open nothing: a non-final refund failure, a delay shipping outside the rule, a delay with no promised date, and a dispute already `won`.
  - `a refund the bank's dispute refused or took back` covers refused or reversed refunds. While a dispute is open they are left to the dispute to-do and open no task of their own.
  - Once no dispute is open, they open their own to-do that tells staff to check the dispute.
  - The visible part of the file ends partway through this group. The clearers, the bell and mail checks, and who is told are not visible.

## Relationships
- Emits events via `@kernel/events` (`emitDomainEvent`, `resetDomainEvents`, `DomainEventMap`). The `eventId` imitates the one `@kernel/outbox` stamps.
- Boots the real module set from `src/modules.ts` (`enabledModules`) through `@kernel/registry` (`registerModules`).
- Imports `paymentService` and `paymentAttentionMinutes` from `@modules/payments` (`src/modules/payments/index.ts`), and `src/modules/payments/config.ts` is also a neighbor. The visible cases use `paymentService`'s `disputeStanding` method as a spy target.
- Imports `notificationsService` from `@modules/notifications`, for the staff bell, and mocks the mailer adapter.
- Also imports `callerInScope` (`@kernel/permissions`), `settleOutboxNudges` (`@kernel/outbox`), `DEPLOYMENT_TENANT_ID` (`@kernel/access/tenant`), `shopTimezone`, `dayInZone` (`@domain-primitives/time`), `createUser` and `asRole`. The visible portion doesn't use them, so they presumably serve the later cases.
- Reads stored tasks with `findAllTasks` from `@modules/tasks/tests/factories`.

## Notes
- Mailer mocking sits at the adapter level: the queue, not actual delivery, is asserted.
- `it.each` rows use `as const` tuples, and some payloads are cast `as never` to fit the generic `emitDomainEvent` typing.
- Task `dueAt` assertions use fixed far-future dates (2031) so they don't depend on the current time.
