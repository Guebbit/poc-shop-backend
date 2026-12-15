---
source: src/modules/returns/services/withdraw.ts
source_sha256: b381969a0fd47a3f12b9abd2f5df67a35effd6ded5fc39001c6801ee2def138c
context_sha256: 1f549cd7568e880fbe4a151b5668a6023641760de0235a4624de9cd504340443
generated_at: 2026-12-14T14:06:01.912053+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/services/withdraw.ts

## Purpose
Implements the "withdrawal before dispatch" flow. It cancels and refunds an order in full through `orders`' own cancel, and writes a `Return` that is closed at birth. That record has no lines and serves as the dated proof of the withdrawal. It also enqueues the acknowledgement mail. Staff can record a withdrawal the buyer stated by phone, email or letter, with the stated day and channel on the record.

## Key elements
- **`withdrawBeforeDispatch(order, input, opener, authContext, context, openAsReturn)`** – the exported entry point. It chooses one of three paths:
  - If the shop has started on the order and some items are excluded from withdrawal (made to order), it calls `withdrawEligibleGroups`.
  - If staff are recording the withdrawal, it checks they hold the required keys. If a key is missing, it returns `forbidden(...)`.
  - Otherwise it runs `cancelAndRecord`. On success it nudges the outbox, calls `recordOpened`, awaits the cancel's `settle()` and returns `opened(created)`.
- **`cancelAndRecord`** – one `withTransaction`, taken under the order's lock row (`returnRepository.lockOrder`). Inside it:
  - The orders module's `withdrawWithin` cancels the order.
  - `returnRepository.create(withdrawalRow(...))` writes the closed return.
  - `enqueueRequested` and then `enqueueClosed` add the outbox rows.
  - If the cancel is refused, nothing is written.
- **`withdrawalRow`** – builds the Return document:
  - `status: 'closed'`, `reason: 'withdrawal'`, `lines: []`.
  - `returnPostage` comes from `returnPostagePayer()`.
  - `requestedAt` and the optional `statedVia` come from the opener's statement.
  - `openedBy` is `'staff'` or `'buyer'`.
  - `decidedAt` and `closedAt` are both set to now.
  - `refundAmount` comes from `refundOwedOn`.
- **`refundOwedOn`** – the full `orderTotal` if the order has `paidAt`. Otherwise it is a zero amount padded to the order's currency.
- **`withdrawEligibleGroups`** – for orders with made-to-order goods. It gets shipment groups from the delivery module's `remainderOptions`, drops any group containing an excluded product, and calls `createCancellation` for each remaining group in sequence (`kind: 'cancellation'`, `reason: 'withdrawal'`). It returns the first refusal, the last cancellation written, or `nothingToCancel()` if no eligible group is left.
- **`missingKeyOf`** – returns the first key the staff member lacks, `'create:Refund'` or `'update:Order'`, or `undefined` if they hold both.

## Relationships
- **`orders`** (`@modules/orders`): supplies the cancel used inside the transaction, plus `orderTotal`, `hasShopStarted`, `isBeforeDispatch`, `isExcludedFromWithdrawal` and the `OrderDocument` type.
- **`delivery`** (`@modules/delivery`): supplies the shipment groups used for partial withdrawal.
- **`kernel/permissions` and `kernel/ability`**: `callerForSubject` and `holds` check staff permissions.
- **`kernel/outbox`**: `nudgeOutbox` is called after commit.
- **`domain-primitives/money`**: `padDecimal` produces the zero refund amount.
- **`infrastructure/runtime/database`**: `withTransaction` wraps the cancel and record.
- **`infrastructure/http/response`**: `ResponseReject` is the type of the cancel's refusal.
- **Sibling files in `returns`**:
  - `../repository` (`returnRepository`)
  - `../model` (`ReturnDocument`)
  - `./cancel-remainder` (`createCancellation`)
  - `./ownership` (`openableOrder`)
  - `./outcome` (outcome constructors, outbox enqueue helpers, and the `Opener` and input types)
- **`@modules/shop`**: `returnPostagePayer`.

## Notes
- **Atomicity:** the order cancel, the Return row and both outbox rows commit together or not at all. A refused cancel (a shipment landed first) writes nothing.
- **Race fallback:** if the cancel is refused, the order is re-read with `openableOrder`. If it is no longer before dispatch, the `openAsReturn` callback opens the request as an ordinary return. Otherwise the cancel's refusal is returned. `openableOrder` is used rather than `ownOrder` so the fallback also works for staff.
- **Required staff keys:** `create:Refund` and `update:Order`. Staff withdrawals run the cancel on the operator's scope.
- **Mails:** the acknowledgement is the only mail about the withdrawal itself and has no postage line. The refund's own `order-refunded` mail follows when the money settles.
- **Partial withdrawal:** on the made-to-order path the order itself stays `processing`, and the made-to-order group is not canceled.
- **Unpaid orders:** the refund owed is zero. The cancel releases the stock hold and nothing more.
- Refunds are carried by the cancel's pending-refund marker and the payment sweep, not by this file.
- The module doc links to `docs/modules/returns.md#the-withdrawal-button`.
