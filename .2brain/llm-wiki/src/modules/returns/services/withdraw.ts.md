---
source: src/modules/returns/services/withdraw.ts
source_sha256: 2e0ac150ce4737bbeab176e720ce61bb9ee736b5c7462fcb0d2fda799b3e00c1
context_sha256: 76835dafbd6eb2ddea8695429168a31d83b89eb09287155718de82d0f3e76f53
generated_at: 2026-12-19T12:07:40.777890+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/services/withdraw.ts

## Purpose
Implements the "withdrawal before dispatch" flow. It cancels and fully refunds an order through the `orders` module and writes a `Return` that is closed at birth. That record has no lines and serves as dated proof of the withdrawal. It also enqueues the acknowledgement mail. Staff use the same path to record a withdrawal the buyer stated by phone, email or letter. The record carries the stated date and channel.

## Key elements
- **`withdrawBeforeDispatch(order, input, opener, authContext, context, openAsReturn)`** is the only export and the entry point. It decides which of three paths to take:
  - **Made-to-order goods already started.** If the shop has started on the order, some items are excluded from withdrawal, and live groups hold those goods, it calls `withdrawEligibleGroups`.
  - **Staff without the needed permissions.** It returns `forbidden(...)` if a staff opener lacks a required key.
  - **Normal path.** It looks up the refundable amount, runs `cancelAndRecord`, then on success calls `nudgeOutbox`, `recordOpened`, and the cancel's `settle()`, and returns `opened(created)`.
- **`withdrawEligibleGroups`** handles partial withdrawal. It cancels each eligible shipment group in turn through `createCancellation` (`kind: 'cancellation'`, `reason: 'withdrawal'`). The made-to-order group stays and the order remains `processing`. It returns the last outcome or the first refusal. If no group is left live, it returns `nothingToCancel()`.
- **`cancelAndRecord`** runs one transaction (`withTransaction`). It does these steps in order:
  1. Lock the order row.
  2. Run the order's withdrawal cancel.
  3. Create the closed return.
  4. Enqueue `return.requested` and then `return.closed`.
  
  If the cancel is refused, it returns `{ canceled }` and writes nothing.
- **`withdrawalRow`** builds the closed `Return` document. It sets `reason: 'withdrawal'`, empty `lines`, `returnPostage` from `returnPostagePayer()`, the `requestedAt` and optional `statedVia` from the opener's statement, `openedBy` of `'buyer'` or `'staff'`, `decidedAt`/`closedAt` set to now, and `refundAmount`.
- **`missingKeyOf`** returns `'create:Refund'` or `'update:Order'` if the staff member lacks it, using `holds` and `callerForSubject`.

## Relationships
- **Orders** (`@modules/orders`): the order service does the cancel. `hasShopStarted`, `isExcludedFromWithdrawal` and `isBeforeDispatch` drive branching. `OrderDocument` is the input type.
- **Delivery** (`@modules/delivery`): the delivery service supplies the live shipment groups, typed as `RemainderOption`.
- **Shop** (`@modules/shop`): `returnPostagePayer`.
- **Sibling return services**:
  - `../repository` provides the order lock and return creation.
  - `./cancel-remainder` provides `createCancellation`.
  - `./ownership` provides `openableOrder`.
  - `./outcome` provides the outcome builders and the `Opener`, `CreateReturnInput` and `CreateReturnOutcome` types.
- **Kernel and infrastructure**:
  - `@kernel/outbox` provides `nudgeOutbox`.
  - `@kernel/permissions` and `@kernel/ability` provide the staff permission checks.
  - `@infrastructure/runtime/database` provides `withTransaction`.
  - `@domain-primitives/money` provides `padDecimal`, which formats the refund amount for the order's currency.
  - `@infrastructure/http/response` provides `ResponseReject`, the type of a refused cancel.

## Notes
- **Race with shipment.** If the cancel is refused because a shipment landed first, the code re-reads the order with `openableOrder`. If the order is no longer before dispatch, it calls the supplied `openAsReturn()` callback, which opens the request as a return of goods. Otherwise it returns the cancel's refusal. It uses `openableOrder` and not `ownOrder` so staff are handled too.
- **Atomicity.** The cancel, the return row and both outbox events commit together, so there is never a canceled order without a record, or a record without a cancel. `nudgeOutbox`, `recordOpened` and `settle()` run only after the commit.
- **Refund mail.** The acknowledgement is the only mail about the withdrawal itself. The `order-refunded` mail follows when the money settles.
- **Refund amount on the record.** It is whatever the payment still had to give back, so it can be less than the order total if part was already refunded. It is `'0'` for an unpaid order.
- **Sequential cancels.** Group cancels run one after another because each takes the order's lock row.
- **Staff recording.** The order's withdrawal cancel is told whether the opener is staff and is passed the stated date. The return's `openedBy` is `'staff'` when `opener.staffId` is set.
- **Docs.** The file points to `docs/modules/returns.md#the-withdrawal-button`.
