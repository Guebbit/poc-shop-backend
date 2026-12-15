---
source: src/modules/orders/tests/integration/cancel.test.ts
source_sha256: 9d1eac52d7ad543f4fad2aff16550df28ef92c490b8a700540318a009cb580f9
context_sha256: 1e12ab9e206b242ea7342be96285a1cdadb657c2a1063d0320ff15547877cb06
generated_at: 2026-12-14T13:29:28.784932+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/cancel.test.ts

## Purpose
Integration tests for the order cancellation paths, chiefly `orderService.cancelOnRequestById`. They pin down the invariants that make the customer's one order write safe to expose:
- The status gate and the write are a single statement.
- The caller's scope is part of that same statement, so "someone else's order" and "no such order" both return 404.
- A refusal because the order is in the wrong state returns 409, which is a different status from 404.

It runs against a real test database. The mail queue and the audit and analytics ports are mocked.

## Key elements
- **Module mocks**
  - `@infrastructure/adapters/mailer` is replaced with a `jest.fn()` `enqueueEmail`, exposed as `mockEnqueueEmail`.
  - The audit port is replaced with `auditPortMock()` from `@tests/ports`. This is a replacement rather than a `jest.spyOn`, because spying fails under the swc mutation transform and in Stryker's sandbox.
  - The analytics port keeps its real exports, but `emitAnalyticsEvent` is a `jest.fn()`.
- **Helpers**
  - `seedOrder(user)` creates a product and a one-item pending order.
  - `asUser(user)` builds a customer caller from the user's id.
- **`describe('cancelOnRequestById')`** covers these cases:
  - An owner cancels a pending order.
  - Another user's order returns 404 and stays `pending`.
  - A shipped order returns 409 with code `ORDER_NOT_CANCELABLE`.
  - An admin can cancel an order they don't own.
  - An operator can cancel a `processing` order, and a customer gets 409 for the same order.
  - The system actor, through `cancelForErasureById`, cannot cancel a `paid` order (409). The test name refers to "B21's race".
  - A soft-deleted order returns 404 for its owner.
- **`describe('… who gets their money back')`**
  - It subscribes to `ORDER_CANCELED` via `onDomainEvent` and calls `settleOutboxNudges()` before asserting on the captured payloads.
  - A customer is always refunded (`refund: true`, `cause: 'customer'`), even if they pass `refund: false`. That payload also carries `informedAt`.
  - An admin or moderator can pass `refund: false`, giving `cause: 'operator'`.
  - Operators refund by default.
  - The event is emitted either way.
- **`describe('… audit and analytics')`**
  - It uses `observePort` on `emitAuditEvent` and `emitAnalyticsEvent`.
  - The first case checks that a customer cancel reports `order_canceled`, audited as the customer, with `testCallerContext`.
  - Beyond that case the file is truncated in the source I was given.

## Relationships
- **`services/index` (`orderService`) and `services/cancel`**: the code under test. `cancelForErasureById` is imported directly from `services/cancel`.
- **`repository`**: `orderRepository` seeds states with `updateStatusIfIn`, saves soft-deleted orders and reads back status.
- **`model`**: `orderModel` is imported here.
- **`tests/factories`**: provides `createOrder`, `toOrderItem`, `markOrderPaidAt`, `setWithdrawUntil` and `timelineOf`.
- **`@kernel/events`**: `markDomainEventsWired`, `onDomainEvent` and `resetDomainEvents` capture the `ORDER_CANCELED` event, which comes from `orders/events`.
- **`@kernel/outbox`**: `settleOutboxNudges` flushes the outbox so events are delivered. `outboxEventModel` is imported here.
- **`@kernel/registry` and `orders/module`**: `registerModules` and `ordersModule` are imported, and `registerModules` is not used in the visible portion.
- **`orders/audit` and `orders/analytics`**: supply `ordersAuditActions` and `ordersAnalyticsEvents` for the assertions.
- **`infrastructure/observability/audit` and `…/analytics`**: the mocked ports that the assertions observe.
- **`infrastructure/adapters/mailer`**: `enqueueEmail` is mocked.

## Notes
- `jest.restoreAllMocks()` runs after each test. The events describe block also calls `resetDomainEvents()`.
- Refund and event cases call `markDomainEventsWired()`, because the outbox relay only delivers in a process with subscribed modules.
- Role scoping matters. `processing → canceled` is admin-only. The system actor holds only the `pending → canceled` edge. Moderators hold `update:Order` by name, not through the wildcard scope.
- Several tests create the owner with `username: 'admin'`. Admin callers are built with `asAdmin(id?)`, either with a created admin user's id or with no arguments.
- Some imports are not used in the visible portion: `markOrderPaidAt`, `setWithdrawUntil`, `timelineOf`, `orderModel`, `asRole`, `callerContextAs`, `userService` and `mockEnqueueEmail`. They are probably used in the part of the file that isn't shown.
