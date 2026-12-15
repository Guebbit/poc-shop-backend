---
source: src/modules/orders/domain/lifecycle.ts
source_sha256: 3883b01d20a1af1d13f00ba91c05b04ab7c83268eb830c6794ebe3dc9baa2aa5
context_sha256: eebf9a47904ea86e251b2a72adfe187b3865be4e8046babe84ec4d32afdee14d
generated_at: 2026-12-14T13:20:01.192911+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/lifecycle.ts

## Purpose
Defines the order lifecycle: which status may follow which, and which actor may make each move. The set of statuses comes from the contract (`OrderStatus`). This file adds the edges and the actors that own them, on the edge itself, so the two can't drift. It also supplies the status predicates that services use instead of comparing status literals. A conditional write, `updateStatusIfIn`, makes one racing writer win. This table only decides which `from` set that write is given.

## Key elements
- **`OrderActor`**: `'customer' | 'admin' | 'system' | 'withdrawal'`. `system` is narrower than `admin`: it covers moves nobody makes by hand. `withdrawal` is the consumer's right of withdrawal (Directive Art. 9) and reaches `processing` too.
- **`OrderEvent`**: an edge with `from` (also the conditional write's `from` set), `to`, and `actors`.
- **`ORDER_EVENTS`**: the lifecycle table, keyed by event name.
  - `system`-only events: `pay`, `process`, `ship`, `reopen`, `reship`, `deliver`, `fulfillmentComplete`, `expire`.
  - `cancel` (`pending`/`paid` → `canceled`) is open to customer, admin and withdrawal.
  - `cancelInFulfillment` (`processing` → `canceled`) is open to admin and withdrawal only.
- **`UNDELIVERABLE_EVENT`**: `processing → canceled` for a lost parcel nobody reshipped. It has no actors and is deliberately kept out of `ORDER_EVENTS`.
- **`OrderEventName`**: `keyof typeof ORDER_EVENTS`.
- **`canTransition(from, to, actor)`**: delegates to the validated table built by `defineLifecycle`. Only declared edges count, so staying in the same status is never a transition.
- **`isPayable`**: true when `canTransition(status, paid, 'system')`, which means `pending` only.
- **`canProcessOrder`**: true for `paid`, using the `process` event's own `from`.
- **`canShip`**: true for `processing`, the `from` of `ship`.
- **`isAwaitingGoods`**: true when the status traits say `stockCommitted && beforeDispatch`, i.e. `paid` or `processing`.
- **`canRecordArrival`**: true for `processing` or `shipped`.
- **`hasShopStarted`**: true for anything past `paid`, `canceled` included.
- **`paymentSettled`**: reads `stockCommitted` from the status traits.
- **`canOverrideTo(from, to, digitalOnly?)`**: the admin override rule.
  - It is forward-only along `paid → processing → shipped → delivered`.
  - It can land only on `processing`, `shipped` or `delivered`.
  - A digital-only order can never target `shipped`.
  - A `from` outside the sequence (`pending`, `canceled`) never qualifies.
- The file continues past this point. The visible content introduces a helper for listing the statuses an override from a given status could land on.

## Relationships
- **`src/domain-primitives/lifecycle.ts`**: supplies `defineLifecycle`, which validates the table at load and produces the edge queries behind `canTransition`.
- **`./status-traits`**: supplies `ORDER_STATUS_TRAITS`, read by `isAwaitingGoods` and `paymentSettled`.
- **`src/modules/delivery/services/*` and `src/modules/orders/services/*`** (including `cancel.ts`), plus **`src/modules/orders/domain/fulfillment.ts`** and **`index.ts`** in the same folder: neighbors in the dependency graph. The visible code states these specific links:
  - `cancel()` reads `statusesLeadingTo(canceled, 'system')`.
  - `markUndeliverable` is the one door for `UNDELIVERABLE_EVENT`.
  - `markProcessing` writes with the `process` event's `from`.
  - `delivery`'s start door and the `start:Shipment` door are the callers of `process`.
  - `payments` is the only caller of `pay`.

## Notes
- A service should name an event and read its `from` from the table. It should not guess a `from` from other columns.
- `UNDELIVERABLE_EVENT` is kept out of `ORDER_EVENTS` because a `system` actor on `processing → canceled` would make `statusesLeadingTo(canceled, 'system')` include `processing`. The three system cancels would then match orders in fulfillment.
- `expire` is separate from `cancel` so the reservation sweep can never cancel an order that landed a payment in the same race.
- `reopen` (`shipped → processing`) and `reship` (`delivered → processing`) are the table's two backward moves. Both are `system`-only, and `canOverrideTo` stays forward-only.
- `canOverrideTo` is deliberately independent of `canTransition`. An override exists to skip a `from` gate, so reusing the table would defeat it.
- `canProcessOrder` and `canShip` check the event's `from` set directly rather than going through `canTransition`. That way a pre-check and the write can't disagree.
- `canTransition` does not stop a repeated settlement. The conditional write's `from` filter does.
