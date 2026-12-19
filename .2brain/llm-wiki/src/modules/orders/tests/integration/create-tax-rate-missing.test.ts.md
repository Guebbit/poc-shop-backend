---
source: src/modules/orders/tests/integration/create-tax-rate-missing.test.ts
source_sha256: 9aa8c6f5b4f83e4b0b377211e010986eac668f36f0f05818a12d78122888a913
context_sha256: 6760273de6a3ab6e49f157d4c1fa669b217545aee7554c7a21c94b270de1f5f6
generated_at: 2026-12-19T11:47:43.661243+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/create-tax-rate-missing.test.ts

## Purpose
Integration test for `orderService.create` when a product's tax class has no VAT rate in force. It checks that a staff order is refused with a 409 `ORDER_TAX_RATE_MISSING` error that names each offending line. It also checks that nothing is written or held, and that the refusal opens the same per-class to-do task that a checkout refusal would.

## Key elements
- **Mailer mock**: `@infrastructure/adapters/mailer` is mocked so `enqueueEmail` resolves to nothing. The queue (tasks) is the thing under test, not the mail.
- **`setupTestDb()`**: sets up the test database.
- **`beforeEach`**:
  - resets domain events and calls `registerModules(enabledModules)`;
  - adds a `standard` rate of 0.22, valid from the start of the shop day 30 days ago. Only the `reduced` class is left without a rate.
- **`afterEach`**: resets domain events.
- **Test "answers 409 ORDER_TAX_RATE_MISSING…"**:
  - creates a user and a `reduced`-class product ("A Book", `onHand: 5`);
  - calls `orderService.create` as an `admin` caller for quantity 2;
  - asserts status 409 and an error with code `ORDER_TAX_RATE_MISSING`, whose `details.lines` holds `productId`, `title` and `taxClass`;
  - asserts `countOrders()` is 0 and the product counters are unchanged (`onHand: 5, reserved: 0, available: 5`).
- **Test "opens the to-do…"**: attempts the same kind of order, then filters all tasks by `TaskKind.tax_rate_missing`. It expects exactly one task, whose `link.id` is `'reduced'`.

## Relationships
- `orderService` (`orders/services`) is the unit under test.
- `@kernel/events` (`resetDomainEvents`) and `@kernel/registry` (`registerModules`), together with `enabledModules` from `src/modules.ts`, wire up the module event handlers. The task is opened through this wiring.
- `@modules/shop` provides `startOfShopDay` for the rate's `validFrom`.
- Factories supply the fixtures and queries:
  - users: `createUser`;
  - products: `createProduct`, `countersOf`;
  - tasks: `findAllTasks`;
  - tax rules: `addRate`, `dayFromToday`;
  - orders: `countOrders`.
- `@types` provides `TaskKind`.
- `tests/support` provides `setupTestDb`, `callerContextAs` (the caller context) and `asReject` (narrows the result to a rejection).

## Notes
- Both tests rely on the `beforeEach` standard rate. It makes the `reduced` class the only one missing.
- The second test does not check the service's return value. It only checks the side effect, a single task linked to the class `reduced`.
