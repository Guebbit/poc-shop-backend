---
source: src/modules/orders/services/retention.ts
source_sha256: 2662961c3a450af0fcea4c94950a3bee5c8f8fcec5e13894ecf24999d89697e7
context_sha256: 7eab6e98c3c9da4e6b0adde8effae042be9c7ef24e5f52bcf4a9620337508820
generated_at: 2026-12-14T13:27:09.603570+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/retention.ts

## Purpose
Implements what happens to order data when an account is erased or goes inactive. Orders are kept as invoices (GDPR Art. 17(3)(b)/(e)), so erasure detaches the person from them (unsets `userId`), and a later sweep scrubs the remaining PII. The file also cancels never-paid orders left by an erased account.

## Key elements
- `detachUserId(userId, session)`: the `personalData.erase` hook. It unsets `userId` on every order the account placed and starts each order's PII clock. It runs inside the caller's hard-delete transaction and logs the count detached.
- `startOrderPiiClock(userId)`: the `personalData.minimise` hook for inactive accounts. It starts the same PII clock but keeps `userId`, so the customer still sees their order history. It is idempotent, because orders that already have a clock are skipped.
- `anonymizeDueOrders()`: the sweep used by `reap:orders`. It scrubs remaining PII on orders whose clock has started and whose claim window has closed, using `orderPiiDaysAfterGuarantee()` and `orderPiiDaysUndelivered()` from config. It returns the number of orders scrubbed.
- `cancelUnpaidOrders(orderIds)` (private): calls `cancelForErasureById` for each order. It never rejects. A failed cancel or a `!result.success` result is logged, and the remaining orders are still processed.
- `eraseUserOrders(userId, session)`: `orders`' `personalData.erase` hook.
  - It reads the ids of the account's open unpaid orders, then runs `detachUserId`, then `clearTimelineActor(userId, session)`.
  - It returns a deferred `AfterErase` callback that cancels the unpaid orders, or `undefined` if there are none.

## Relationships
- `../repository` (`orderRepository`): provides `detachUserId`, `startPiiClock`, `scrubDueForAnonymization` and `findOpenUnpaidIdsOf`, which do all the persistence.
- `../config`: supplies the retention windows used by `anonymizeDueOrders`.
- `./cancel`: `cancelForErasureById` cancels unpaid orders. Per the doc comments, this releases the stock hold and, via `ORDER_CANCELED`, cancels the open payment intent.
- `./timeline`: `clearTimelineActor` removes the erased user's name from timeline entries.
- `@kernel/registry`: the source of the `AfterErase` type returned by `eraseUserOrders`.
- `@infrastructure/adapters/logger`: used for info, warn and error logging.
- The doc comments say `reap:orders` calls `anonymizeDueOrders`, and that the erase and minimise hooks are `personalData.*` hooks. The wiring itself is not in this file. `src/modules/orders/jobs.ts`, `src/modules/orders/services/index.ts` and the tests (`tests/integration/erasure-shop.test.ts`) are listed as graph neighbors, but this file's content does not show how they use it.

## Notes
- The cancel is returned, not run, because it affects stock and payment state in other modules that cannot roll back. The caller must run it only after the erasure transaction commits.
- Order ids are read before `detachUserId` runs, because detaching unsets the `userId` used to find them.
- Paid orders are only detached, since they are the invoice. Never-paid orders are cancelled and their PII is scrubbed at once. The cancel does not send the expiry mail, because the account's address no longer belongs to anyone.
- If a cancel fails, the reservation sweep will still cancel the order when its hold times out.
- `// Stryker disable` comments exclude the logging calls from mutation testing.
