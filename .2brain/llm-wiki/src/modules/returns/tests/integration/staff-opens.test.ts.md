---
source: src/modules/returns/tests/integration/staff-opens.test.ts
source_sha256: d763278b918dad29753ab98705d6961d6a1b74bb047bff9217a896e1ee7b4e2f
context_sha256: d047015bcd706f04c58804113db2b1feec0ec670f7afab06bffddd6a41711d2b
generated_at: 2026-12-14T14:07:45.231876+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/integration/staff-opens.test.ts

## Purpose
Integration tests for staff (support/moderator) acting on a buyer's behalf in the returns module. They cover opening a return the way a phone call would ask for it, waiving the shop's deadline and the Art. 16 exclusion with the waiver recorded on the return, and recording a withdrawal the buyer stated outside the shop. The withdrawal is judged on the day it was sent, not the day it was read.

## Key elements
- **Mocked mailer**: `@infrastructure/adapters/mailer` is replaced with a `jest.fn()` `enqueueEmail`. Tests assert which mail was enqueued, e.g. a single `returns.notice` with the subject "We opened your return".
- **Audit capture**: `registerAuditSink` collects `AuditEntry` rows into `audited` for each test.
- **`beforeEach` / `afterEach`**: register the `paymentsModule` and `returnsModule` via `registerCheckoutModules`, reset the audit list and mailer mock, then call `resetDomainEvents()` and `jest.restoreAllMocks()`.
- **`buyerWithOrder(wanted)`**: creates a user with a unique email, a shirt (30.00) and a mug (10.00), and an order. It reserves inventory through `inventoryService.reserveForOrder`.
  - `Wanted` options: `madeDaysAgo`, `excluded` (mug marked `noWithdrawal`) and `status`.
- **`deliveredOrder`**: builds on `buyerWithOrder`, carries the order to `delivered`, and sets the withdrawal end date with `endsInDays` (default 7, may be negative). It then settles outbox nudges and clears the mail mock.
- **`paidOrder`**: a pending order paid by card with `payByCard`, then settled and mail-cleared.
- **`staff(role)`**: returns the `[auth, callerContext]` pair for `support` or `moderator`.
- **Test groups**:
  - `staff opening a return for the buyer` covers:
    - Opening a return directly as `approved`, with `openedBy: 'staff'`, empty `policyExceptions`, and `decidedAt` set.
    - Emitting the `return.requested` and `return.decided` outbox events.
    - Writing an audit row with `onBehalfOfBuyer: true`.
    - Recording the staff actor on the order timeline.
    - Setting the order's `returnStatus` to `in_progress`.
    - Dating a return by `requestedAt`, and refusing a future date or one before the order (`RETURN_STATEMENT_INVALID`).
    - Refusing `statedVia` on a non-withdrawal reason.
    - Returning 404 to staff without `update:Return` (warehouse) and to a stranger.
    - The quantity guard (`RETURN_LINES_INVALID`).
    - Declined returns being final, so a new return is opened instead (`RETURN_NOT_DECIDABLE` on re-approval).
  - `what staff waive, and what they cannot` covers:
    - A goodwill return past the deadline, recorded as `window_closed`.
    - No exception recorded when the buyer asked inside the window and staff opened it late.
    - The file's visible content ends partway through the next case.

## Relationships
- **`returnService`** (`../../services`) is the main subject: `createReturn`, `approveReturn` and `declineReturn`. **`returnRepository`** (`../../repository`) is used to check that no return was created. **`returnsModule`** (`../../module`) is registered for the tests.
- **`@kernel/outbox`**: `outboxEventModel` is read to assert events, and `settleOutboxNudges` flushes them.
- **`@kernel/events`**: `resetDomainEvents` runs in teardown.
- **`@infrastructure/adapters/mailer`**: mocked, with calls inspected.
- **`@infrastructure/observability/audit`**: the audit sink captures entries.
- **Payments**: `paymentsModule` is registered, and `payByCard` from the payments factories is used in `paidOrder`. `paymentService` is imported from `@modules/payments`.
- **Inventory**: `inventoryService` is imported from `@modules/inventory` and used to reserve stock for the fixture orders.
- **Test factories** from orders, products, delivery (`carryOrderTo`) and users build fixtures and read order state, including `setWithdrawUntil` and `timelineOf`.

## Notes
- The tests call the service directly, not through HTTP. Authorization and audit context come as a pair from `asSupport()`/`asModerator()` and `callerContextAs(role)`.
- `paymentService` is imported, and `paidOrder`, `setConformityUntil` and `asReject` appear in the imports or helpers. The visible portion of the file doesn't show `paidOrder` or `setConformityUntil` being used.
- Each fixture settles the outbox and clears the mail mock, so assertions only see mail and events produced by the action under test.
