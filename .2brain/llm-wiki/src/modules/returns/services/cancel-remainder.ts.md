---
source: src/modules/returns/services/cancel-remainder.ts
source_sha256: 2245e5561283a204cb2282558f0a4af20dd7c85e81ebd115f1b761916706557e
context_sha256: 3cf4a41eba18cd17b58a442510291ddd52dac2e8036ba62f7e2260071e23b6be
generated_at: 2026-12-14T14:03:14.180673+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/services/cancel-remainder.ts

## Purpose
Implements cancelling the unshipped remainder of a single fulfillment order, recorded as a `Return` with `kind: 'cancellation'` that is closed at creation. It exists because, once something has shipped, an order can no longer be canceled whole. The remainder is canceled per fulfillment order, either by the buyer (as a withdrawal) or by staff holding the refund key. `returns` owns this because the cancel touches delivery, inventory, the Return record and the refund.

## Key elements
- **`createCancellation(input, authContext, context)`** (exported): entry point for `POST /returns` with `kind: cancellation`. Returns a `CreateReturnOutcome` (refused, or the closed cancellation). Its body is cut off in the visible source, so only its signature and doc comment can be described here.
- **`refuseCaller(...)`**: pre-write permission and validation checks, in this order:
  1. A buyer naming any reason other than `withdrawal` gets `badCancellation()`.
  2. A staff caller without the `create:Refund` key gets `forbidden`. This check runs before the statement and window checks.
  3. `checkStatement` validates the stated day and channel.
  4. `cancelRefusalOf` is called again with the statement date, which yields `window-closed` (`windowClosed()`) or `excluded` (`badLines('excluded')`).
  
  Returns a refusal outcome or the validated `Statement`.
- **`cancelUnderLock(...)`**: the single transaction (`withTransaction`). Steps:
  1. Lock the order row (`returnRepository.lockOrder`) and load the earlier returns.
  2. Mark the lines canceled through the delivery service. A failed result maps to `'not-found'` or `'nothing-to-cancel'`.
  3. Compute the refund breakdown with `cancellationRefundOn`.
  4. Release stock through the orders service.
  5. Create the Return row and enqueue the `requested` and `closed` outbox events.
  6. Open a refund record through the payments service, only when the amount is above zero.
- **`rowFor(...)`**: builds the closed Return document. It sets `status: 'closed'`, `kind: 'cancellation'`, `openedBy` (buyer or staff), `fulfillmentOrderId`, line snapshots (title, unit price), `returnPostage`, decided/closed timestamps, `refundAmount` and `shippingRefund`.
- **`refund(...)`**: after commit, sends the opened refund through the payments service. It does nothing when no refund was opened.
- **`announceCanceled(...)`**: post-commit side effects. In order: `nudgeOutbox`, `recordOpened` (audit), the optional `reportCanceled` callback, forgetting availability entries via the inventory service, `syncReturnStatus`, then `refund`. Resolves to `opened(created)`.
- **`Canceled`** (internal interface): the transaction's result (`created`, `lines`, `opened`, optional `reportCanceled`).

## Relationships
- **`src/modules/delivery/index.ts`**: the `@modules/delivery` entry point, imported for the delivery service (used inside the transaction to mark lines canceled, including a waiting-for-stock flag and an optional `reportCanceled` callback) and `ActRefusal`.
- **`src/modules/inventory/index.ts`**: the `@modules/inventory` entry point, imported for the inventory service, used after commit to clear availability entries.
- **`src/modules/orders/domain/rules.ts`** and the `@modules/orders` entry: this file imports `isBuyer`, `OrderDocument` and the orders service from `@modules/orders`. Stock released for a fulfillment order waiting for stock is marked `kind: 'backorder'`, so the preorder allowance is returned rather than shelf units.
- **`@modules/payments`**: the payments service opens the refund record inside the transaction and sends it after.
- **`@modules/shop`**: `returnPostagePayer()` for the row's `returnPostage`.
- **Sibling services**: `cancel-right` (`cancelRefusalOf`), `cancellation-refund` (`cancellationRefundOn`), `projection` (`syncReturnStatus`), `refund-due` (`refundDueFor`) and `outcome` (outcome builders, `enqueueRequested`, `enqueueClosed`, `recordOpened`).
- **`../repository` and `../domain`**: `returnRepository` (lock, find, create) and `checkStatement`.
- **`src/domain-primitives/money.ts`**: `NO_MONEY` and `toMinorUnits`, used for the zero-refund check.
- **`src/kernel/outbox.ts`**: `nudgeOutbox`, called after commit.
- **`src/infrastructure/runtime/database.ts`**: `withTransaction`.
- **`src/infrastructure/persistence/create-repository.ts`**: `toObjectId`.
- **`src/infrastructure/http/response.ts`**: `generateReject` is imported.
- **`src/infrastructure/i18n/index.ts`**: `t` is imported.

## Notes
- The transaction commits the Return and the refund record first. Only the provider call happens afterwards. If it fails or is refused, the record stays open for the payment sweep, and the Return is already closed.
- Refund due dates come from `refundDueFor(created, {})`. A comment explains that goods never left, so only the 14-day withdrawal period can date it, and a goodwill cancel has none.
- The buyer's acknowledgement mail is sent via the `return.requested` outbox event, not directly.
- `rowFor` uses a non-null assertion on the product lookup. A comment notes the lines come from the order's own fulfillment orders.
