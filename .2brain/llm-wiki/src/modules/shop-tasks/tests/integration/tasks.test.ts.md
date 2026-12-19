---
source: src/modules/shop-tasks/tests/integration/tasks.test.ts
source_sha256: 186f9bd4c22b7d6c522e444082b4f3d1459a60d61c0ff51de26c14a0027f4781
context_sha256: 91f2427780daa4536c88d72ebcfbb35b7f6e45f2338c9904b7c4790024bb6ac4
generated_at: 2026-12-19T12:11:23.163943+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/tests/integration/tasks.test.ts

## Purpose
Integration test for the shop's to-do (task) system, driven as production drives it. It registers the real modules, emits payment, inventory, order and fulfillment domain events (each with an outbox-style `eventId`), reads the resulting tasks back from storage, and checks the staff notification and mail on the other end. It covers each task opener and clearer, the screen each task opens, who is told, and the reach of the delay rule. The engine's own rules (dedup, replays, staff closing first) are tested elsewhere, in `tasks`.

## Key elements
- **Setup**
  - `setupTestDb()` provides the test database.
  - `jest.mock` replaces `@infrastructure/adapters/mailer`, so `enqueueEmail` is a mock (`mockEnqueueEmail`) and the cases assert which mail was enqueued.
  - `beforeEach` resets the mock, sets `NODE_SUPPORT_EMAIL=desk@example.com` and `NODE_LEGAL_COUNTRY=IT` through `setEnvironment`, calls `resetDomainEvents()`, then calls `registerModules(enabledModules)`.
  - `afterEach` resets domain events and restores mocks.
- **Helpers**
  - `nextEventId()` returns a fresh `event-N` id, standing in for the outbox row id.
  - `allTasks` (an alias of `findAllTasks`) returns every stored task.
  - `onlyTask()` asserts exactly one task exists and returns it.
  - `standing(open)` spies on `paymentService.disputeStanding` to fake whether a dispute is open.
- **Fixtures**
  - Ids: `PAYMENT`, `ORDER`, `RETURN`.
  - Payloads: `MISMATCH_PAYLOAD`, `REFUND`, `REVERSAL`, `UNRECORDED`, `SHORT`, `DISPUTE`, `DELAY`.
- **`OPENERS` table** maps each event to the task kind it opens, its route set, and its work screen:
  - `payment.refund_owed_by_hand` → `manual_refund_owed`, `PaymentRefunding`, `sales/payments?tab=attention`
  - `payment.refund_failed` (final) → `refund_refused`, `PaymentRefunding`, `sales/payments?tab=attention`
  - `payment.refund_reversed` → `refund_reversed`, `PaymentRefunding`, `sales/payments?tab=attention`
  - `payment.amount_mismatch` → `amount_mismatch`, `AuditDisplay`, `sales/payments`
  - `payment.refund_unrecorded` → `refund_unrecorded`, `PaymentRefunding`, `sales/payments?tab=attention`
  - `payment.return_refund_short` → `return_refund_short`, `ReturnReceiving`, `returns/<id>`
  - `payment.dispute_opened` → `dispute`, `PaymentRefunding`, `sales/payments?tab=attention`
  - `inventory.hold_orphaned` → `paid_without_hold`, `InventoryManagement`, `orders/<id>`
  - `order.tax_rate_missing` → `tax_rate_missing`, `TaxRuleManagement`, `tax-rules`
  - `fulfillment_order.delayed` (US) → `consent_due`, `OrderEditing`, `orders/<id>`
- **`describe('what opens a task')`**
  - A parameterised case checks that each opener produces one task with the expected kind, `routeSet` and `work`, with status `new`, source `system`, a defined `openKey`, and a `dueAt` date.
  - The mismatch task's message contains the expected and received figures and links the payment.
  - A dispute is due at the provider's `evidenceDueBy`.
  - A consent reminder is due 30 days after the agreed date.
  - A repeat event keeps the earlier due date.
  - Four cases open nothing: a refusal the sweep will retry, a delay shipping to `DE`, a delay with no promised date, and a dispute already `won`.
- **`describe('a refund the bank's dispute refused or took back')`**
  - Uses `standing(true)` to check that refund refusals and reversals with a `disputed` reason are left to the dispute to-do while a dispute is open.
  - The visible part of the file ends partway through this block.

## Relationships
- Imports `enabledModules` from `src/modules.ts` and passes it to `registerModules` in `src/kernel/registry.ts`, so the real module set is wired up.
- Emits events with `emitDomainEvent`, clears them with `resetDomainEvents`, and uses the `DomainEventMap` types from `src/kernel/events.ts`.
- Imports `settleOutboxNudges` from `src/kernel/outbox.ts` and `callerInScope` from `src/kernel/permissions.ts`. These are not used in the visible portion.
- Imports `DEPLOYMENT_TENANT_ID` from `src/kernel/access/tenant.ts`, which is not used in the visible portion.
- Mocks `enqueueEmail` from `src/infrastructure/adapters/mailer.ts`.
- Spies on `paymentService` from `src/modules/payments/index.ts` for `disputeStanding`.
- Imports `paymentAttentionMinutes` from the payments module and `notificationsService` from the notifications module. The visible portion does not use them.
- Imports `dayInZone` from `src/domain-primitives/time.ts` and `shopTimezone` from `@modules/shop`. The visible portion does not use them.
- The other listed neighbors (`src/modules/delivery/services/read.ts`, `src/modules/products/services/search.ts`, `src/modules/payments/config.ts` and the services indexes under notifications and payments) are not used in the visible portion and probably serve the later cases.
- Uses `findAllTasks` from `@modules/tasks/tests/factories`. Also uses the shared test helpers `setupTestDb`, `asRole`, `setEnvironment` and `createUser`.

## Notes
- Event payloads are published with an `eventId` option, mimicking the id the outbox relay stamps. The emitted events drive the whole flow, with no direct calls to the task engine.
- `ORDER` and `PAYMENT` are real `ObjectId` strings because the system reads them back as `ObjectId`s, for example to mail the buyer.
- Whether a delay opens a task depends on the ship country and on `NODE_LEGAL_COUNTRY`. The test sets `IT`, so a US shipment opens a task and a `DE` shipment doesn't.
