---
source: src/modules/returns/tests/integration/cancel-remainder.test.ts
source_sha256: d23e0fcd133ec2a33d5c0246070d07b8f71b80a1b210c25171ee9b44d109ca45
context_sha256: c336f7cebe3c47e181c2f5265ea5cc254bccd4e2d6140caa2ba178e97deb4469
generated_at: 2026-12-14T14:06:29.945799+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/integration/cancel-remainder.test.ts

## Purpose
Integration test suite for cancelling what has not shipped: a Return with `kind: 'cancellation'` that is closed at creation. It runs against a real test database and the real `fake` payment provider. It pins that lines, stock, the order summary and the Return row commit together; that money (canceled lines, plus delivery only on the cancel or return that takes the last unit) is refunded once; that the buyer's path and staff's path (under the refund key) differ in who may use them; and that what `GET /returns/options` quotes matches what the cancel then refunds.

## Key elements
- `mockEnqueueEmail` / `returnNotices()`: `@infrastructure/adapters/mailer` is replaced with a `jest.mock`. `returnNotices()` filters the enqueued calls down to the `returns.notice` template.
- `partlyShipped(mugOverrides, madeDaysAgo)`: builds a 75.00 order and ships only the two shirts through `deliveryService.shipFulfillmentOrder`. The unshipped mug is the "remainder". It returns the user, products, `orderId` and `fulfillmentOrderId`.
- `paidMixed(mugOverrides, status, madeDaysAgo)`: builds the order before anything ships. It has two shirts (30.00), a mug (10.00) and 5.00 delivery. The units are reserved through `inventoryService.reserveForOrder`, paid by card via `paymentService.createIntent` and `confirmPayment`, and the order status is then forced. A `noWithdrawal` mug gets its own fulfillment order.
- `Fixture`: the return type of `partlyShipped`, handed to each case.
- `buyerCancels(fixture)`: calls `returnService.createReturn` as the customer with `reason: 'withdrawal'`, `kind: 'cancellation'` and the fulfillment order id.
- `created(outcome)`: unwraps a successful outcome and throws on a refusal.
- `returnShippedGoods(fixture, reason)`: withdraws from the shipped goods. It approves the return first when the reason is `defective`, then receives it as admin.
- `refundsOf(orderId)`: lists the payment's refunds as `{ reason, amount }`.
- `describe('the buyer cancelling what has not shipped')`: the cases visible here check that:
  - the cancellation is closed, refunds 10.00 and restocks the mug;
  - it is still born closed when the payment has nothing left, and emits a `payment.return_refund_short` outbox event;
  - the refund is stamped with a `withdrawal` due date from `withdrawalRefundDueBy`;
  - the fulfillment order closes, and the order becomes `shipped`, or `delivered` if all shipments had arrived, with `withdrawUntil` counted from the cancel;
  - a refusal case starts with a non-withdrawal reason, lines, and a missing fulfillment order.

## Relationships
- Services under test: `returnService` (`../../services`), `returnsModule` (`../../module`) and `returnRepository` (`../../repository`).
- `@modules/delivery`: `deliveryService` ships the shirts, and the delivery test factories provide `fulfillmentOrdersOf`, `shipmentsOf` and `deliverEverything`.
- `@modules/inventory`: `inventoryService` reserves stock.
- `@modules/orders`: `withdrawUntilFrom` and `withdrawalRefundDueBy` compute the expected dates. The order factories are `createOrder`, `forceOrderStatus`, `readOrder`, `setWithdrawUntil`, `timelineOf` and `toOrderItem`.
- `@modules/payments`: `paymentService`, `paymentsModule` and the factories `refundOrderPayment` and `storedRefundStamps`.
- `@scenarios/support/doubles/payments/fake`: supplies `fakePaymentProvider`.
- `@kernel/events` (`resetDomainEvents`) and `@kernel/outbox` (`outboxEventModel`, `settleOutboxNudges`): reset event state and read the outbox facts.
- `@infrastructure/observability/audit`: `registerAuditSink` and `AuditEntry` are imported to capture audit entries.
- `@kernel/access/tenant`: `DEPLOYMENT_TENANT_ID`.
- `@modules/access/tests/factories`: `seedMembership`.
- `@infrastructure/adapters/mailer`: mocked.

## Notes
- `setupTestDb()` runs once. `registerCheckoutModules([paymentsModule, returnsModule])` runs before each test. `resetDomainEvents()` and `jest.restoreAllMocks()` run after each.
- A module-level `customers` counter gives each fixture a distinct email (`cancel-N@example.com`).
- The `createdAt` offset (`madeDaysAgo`) lets cases simulate orders placed earlier.
- Several imports are not used in the visible portion of the file, such as `fakePaymentProvider`, `shipmentsOf`, `seedMembership` and `registerAuditSink`. They are presumably used by cases further down.
