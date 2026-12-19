---
source: src/modules/returns/tests/integration/service.test.ts
source_sha256: 0b685469821780c2660e567570c8fc2f0d9cbdb6a0165520815b490f31c5e858
context_sha256: babfad5f8d778c4328704be6c73109a015f5d30f5651f5045b857f178f527e48
generated_at: 2026-12-19T12:08:14.551862+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/integration/service.test.ts

## Purpose
Integration tests for the returns service, run against a real test database. Only the mail queue and the audit port are mocked. The tests check the conditional writes and scoping: a withdrawal before dispatch cancels the order and refunds the payment, a return on shipped goods writes lines and quantities, and two staff deciding the same request race.

## Key elements
- **Mocks**
  - `@infrastructure/adapters/mailer` is replaced, so `enqueueEmail` is a `jest.fn` (`mockEnqueueEmail`). Cases assert which mail was enqueued, for example `'returns.notice'`.
  - `@infrastructure/observability/audit` is replaced with `auditPortMock()` from `@tests/ports`. It is replaced rather than spied on because `recordAudit` closes over its own module's `emitAuditEvent`. `mockEmitAuditEvent` exposes the calls.
- **Setup and teardown**
  - `setupTestDb()` provides the database.
  - `beforeEach` calls `registerCheckoutModules([paymentsModule, returnsModule])` and clears both mocks.
  - `afterEach` calls `resetDomainEvents()` and `jest.restoreAllMocks()`.
- **Fixtures**
  - `orderIn(status)` creates a customer with a unique email, a Shirt (30.00 × 2) and a Mug (10.00 × 1), and an order forced to `status`. For `shipped` or `delivered` it creates the order as `processing`, then calls `carryOrderTo` so real shipments exist. It then calls `settleOutboxNudges()` and clears the mail mock.
  - `buyer(user)` returns an `asCustomer` caller.
  - `deliveredOrder()` is a delivered order with a 7-day withdrawal window set through `setWithdrawUntil`.
  - `orderWithExcluded()` is a Shirt plus an "Engraved mug" with `noWithdrawal: true`.
  - `onlyExcludedOrder()` is an order made only of an excluded mug.
- **Test group `a withdrawal before dispatch`** (the only group visible in the supplied portion)
  - For `pending`, `paid` and `processing` orders, `createReturn` with reason `withdrawal` cancels the order. It writes a return that is already `closed`, with no lines and with `decidedAt` and `closedAt` set. Exactly one `returns.notice` mail is enqueued.
  - The refund is `0.00` for an unpaid order. For an order paid with `payByCard`, it is `70.00`.
  - `RETURN_REQUESTED` and `RETURN_CLOSED` are each emitted once, in that order, after the outbox settles.
  - The order's `returnStatus` stays `'none'`.
  - A second withdrawal fails with `RETURN_ORDER_NOT_RETURNABLE`, and only one return exists.
  - Another customer, and staff without `update:Return` (`asRole('warehouse')`), get a 404.
  - Admin without `requestedAt` gets a 422 with `RETURN_STATEMENT_INVALID`, and the order is untouched.
  - Any reason other than withdrawal before dispatch, such as `defective`, gets `RETURN_ORDER_NOT_RETURNABLE`.

## Relationships
- **Service under test:** `returnService` (`../../services`), `returnRepository`, the `RETURN_REQUESTED` and `RETURN_CLOSED` events, `returnsAuditActions`, `collectPersonalData` and `returnsModule`. All are imported from sibling returns files.
- **Orders:** `orders/tests/factories` supplies `createOrder`, `readOrder`, `toOrderItem`, `setWithdrawUntil` and `setConformityUntil`. `orderService` is imported from `@modules/orders`.
- **Delivery:** `delivery/tests/factories` supplies `carryOrderTo`, `fulfillmentOrdersOf` and `shipmentsOf`. `deliveryService` is imported from `@modules/delivery`.
- **Payments:** `payByCard` from the payments factories, and `paymentsModule`, registered alongside returns.
- **Products and access:** `createProduct` comes from the products factories, and `seedMembership` from the access factories. `DEPLOYMENT_TENANT_ID` comes from `kernel/access/tenant`.
- **Kernel:** `onDomainEvent` and `resetDomainEvents` from `@kernel/events`, and `settleOutboxNudges` from `@kernel/outbox`. Events are delivered through the outbox, so tests settle it before asserting.
- **Mailer and audit:** both `@infrastructure` ports are fully mocked, as described above.

## Notes
- `customers` is a module-level counter that gives each fixture a distinct email, because the users collection keeps one row per email.
- Setup mails (shipped and delivered) are deliberately flushed with `settleOutboxNudges()` and then cleared, so assertions see only the mail from the action under test.
- Callers come from `@tests/callers`, including `asAdmin`, `asManager`, `asRole`, `callerContextAs` and `testCallerContext`. Some of these, along with `asReject`, `asStub`, `setEnvironment`, `withEnvironmentOverrides` and `setConformityUntil`, are imported but not used in the visible portion.
- The failure assertions use the `!outcome.success && ...` pattern. Failures carry `status` and `errors[0].code`, with optional `details.field`.
