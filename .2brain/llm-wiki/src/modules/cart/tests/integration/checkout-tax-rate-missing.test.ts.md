---
source: src/modules/cart/tests/integration/checkout-tax-rate-missing.test.ts
source_sha256: 7fbc6f507c8923e3606cbeee5972f52de053ab8ecc0152d48d6d0f2b20d8cab7
context_sha256: cf1980139306fe9880d176ddb373f5f3fa4e05edd5e89db05d352c47f67999c6
generated_at: 2026-12-19T11:25:29.944126+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/checkout-tax-rate-missing.test.ts

## Purpose
Integration test for checkout when a product's tax class has no VAT rate in force. It checks that the checkout is refused with `CART_TAX_RATE_MISSING` before any order is written or stock is held. It also checks that staff are told through a single `tax_rate_missing` task per class, and that the task closes when a rate is added for that class. The real modules are registered, so the refusal follows the production path.

## Key elements
- `standardOnly`: `beforeEach` helper that adds a 22% `standard` rate valid from 30 days ago. The `reduced` class has no rate.
- `shopperWith(taxClass)`: creates a uniquely named user, gives them an address, creates a product (`onHand: 10`) of the given class, and adds 2 to the cart. It then sets shipping to `pickup` and returns `{ user, product }`.
- `checkOut(userId)`: calls `cartService.orderConfirm` with `testCallerContext`.
- `openMissingRateTasks()`: returns tasks of kind `TaskKind.tax_rate_missing` with status `TaskStatus.new`.
- Test group "a checkout whose product has no rate in force":
  - A refusal returns status 409 and error code `CART_TAX_RATE_MISSING`. The error details list the product ID, title and class. No order is created, and stock counters stay at `{ onHand: 10, reserved: 0, available: 10 }`.
  - Repeated refusals for the same class open exactly one task. The task has `routeSet: 'TaxRuleManagement'` and `link: { type: 'tax_class', id: 'reduced' }`.
  - Adding a rate that starts today closes the task, and the same cart then checks out.
  - Adding a rate that only starts in 3 days also closes the task. Checkout is still refused today, and that refusal reopens the task.
  - A product whose class has a rate checks out and opens no task.
- Test group "a shop with no rate at all":
  - A `standard` product is refused, and a task is opened for `standard`.
  - A `reduced` product opens tasks for both `reduced` and `standard`.

## Relationships
- `src/kernel/events.ts`: `resetDomainEvents` runs before and after each test to clear event state.
- `src/kernel/registry.ts` and `src/modules.ts`: `registerModules(enabledModules)` registers the real modules in `beforeEach`.
- `src/kernel/outbox.ts`: `settleOutboxNudges` waits for the asynchronous outbox work that closes tasks after a rate is added.
- `src/modules/cart/services/index.ts`: `cartService` is the code under test (`addItemById` and `orderConfirm`).
- `src/modules/cart/repository.ts`: `cartRepository` sets the shipping method to set up the cart.
- `src/modules/tax-rules/index.ts`: `taxRulesService` adds rates during the tests. `src/modules/tax-rules/services/index.ts` is a graph neighbour, but this file does not import it directly.
- `src/modules/shop/index.ts`: `startOfShopDay` converts a date to the start of the shop day. `src/modules/shop/service.ts` is a graph neighbour, but this file does not import it directly.
- Test factories supply the fixtures:
  - `addresses/tests/factories`: `giveAddress`.
  - `products/tests/factories`: `createProduct` and `countersOf`.
  - `orders/tests/factories`: `countOrders`.
  - `tasks/tests/factories`: `findAllTasks`.
  - `tax-rules/tests/factories`: `addRate` and `dayFromToday`.
  - `users/tests/factories`: `createUser`.

## Notes
- `@infrastructure/adapters/mailer` is mocked with a stubbed `enqueueEmail`. The tests check the task queue, not sent mail.
- `setupTestDb()` provides the database.
- A module-level `shoppers` counter keeps emails and usernames unique across tests.
- Task closing and reopening happen through the outbox, so tests must call `settleOutboxNudges()` before asserting that a task has closed.
