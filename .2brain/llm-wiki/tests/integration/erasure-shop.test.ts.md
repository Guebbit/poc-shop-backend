---
source: tests/integration/erasure-shop.test.ts
source_sha256: 710a488e95e36a5764c6c7becd9f369d50657179863711b04808a122941fc4c0
context_sha256: 59594936c016056e3134386546ac8bdf4b4058bf9e23477cc11f3c53f8d45f37
generated_at: 2026-12-14T15:37:49.867819+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/erasure-shop.test.ts

## Purpose
Integration test for the shop's half of GDPR Art. 17 erasure. It runs the real deletion cascade for an account that has bought, and checks that personal data goes (address book, contact tasks, and other collections naming the account) while legally required records (invoices, credit notes, returns, and paid orders) remain. `personal-data-erasure.test.ts` only checks that a hook is declared, and the rest of the sweep is in `tests/integration/erasure.test.ts`. The file therefore catches a future "erase everything" change that reaches a tax record.

## Key elements
- `FAKE_SUCCESS_METHOD` (`pm_card_visa`): the fake PSP reference that always succeeds.
- `setupTestDb()`, `beforeEach` with `registerCheckoutModules([...])`, and `afterEach` with `resetDomainEvents()`: they register the addresses, payments, invoicing, returns, notifications, tasks, wishlist and stock-alerts modules for each test, then reset domain events.
- Test 1, "hard delete…": seeds a user, an address, a product, an order, a payment intent and confirmation, an invoice, a refund with a credit note, a declined return, and a contact task.
  - It calls `userService.removeById(id, true, admin)`.
  - It expects the user, the address book and the tasks to be gone, and exactly one invoice, one credit note and one return to remain.
- `SHOP_KEPT_BY_LAW`: the app-wide `KEPT_BY_LAW` plus `orders` (paid order, tax law) and `invoices` (tax law).
- Test 2, "scheduled self-deletion…": seeds a cart, wishlist, stock alert, notification, task, a staff purchase hold on another buyer (with `setBy` set to the user), an unpaid order, a paid order with an invoice, and a return.
  - It first asserts via `collectionsNaming` that all the expected collections name the account.
  - It calls `accountService.scheduleAccountDeletion` and checks the task is still there.
  - It backdates `purgeAt`, then runs `purgeScheduledDeletions()` and `anonymizeDueOrders()`.
  - It expects `purged.purged` to be 1, the user to be gone, and no collection outside `SHOP_KEPT_BY_LAW` to still name the account.

## Relationships
- `@kernel/events` (`resetDomainEvents`): resets event state between tests. Invoices and credit notes are created asynchronously from payment and refund events, which is why the test waits with `eventually`.
- `src/modules/account/services`: `accountService` provides `scheduleAccountDeletion` and `purgeScheduledDeletions`.
- `src/modules/cart/services`: `cartService` is imported and used to add a product to the cart in the second test's seed data.
- `src/modules/payments` (index, module and services): `paymentService` creates and confirms intents. `paymentsModule` is registered, and `payByCard` and `refundOrderPayment` come from the payments test factories.
- `src/modules/invoicing` (module, model): `invoicingModule` is registered. `invoiceModel` and `creditNoteModel` are used to assert that the legal records survive.
- `src/modules/addresses` (module, model, `tests/factories`): `addressesModule` is registered, `giveAddress` seeds an address, and `addressBookModel` checks that it is removed.
- `src/modules/notifications` (module, `tests/factories`): `notificationsModule` is registered and `createNotification` seeds a notification.
- `src/modules/orders` (`tests/factories`, `services/retention`): `createOrder`, `toOrderItem` and `createPurchaseHold` seed data. `anonymizeDueOrders` scrubs the buyer from due orders after the purge.

## Notes
- The file declares `// requires-module: orders, payments, invoicing, returns, cart, wishlist, stock-alerts, products` at the top.
- Test 2 checks before the purge that every seeded collection names the account, so an empty result afterwards means the cascade worked and not that nothing was written.
- Scheduling a deletion is reversible, so the contact task must still exist after scheduling and is removed only at the purge.
- Test 1 checks that tasks matched by email are deleted. Test 2 includes `tasks` in the pre-purge list, and `tasks` is not in `SHOP_KEPT_BY_LAW`, so the post-purge check requires it to be removed too.
