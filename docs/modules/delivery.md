---
type: concept
audience: [developer]
---

# delivery

Shipping rates as pure rules, fulfillment orders, the staff doors that cut a shipment, record its arrival, report it lost and hold or release a fulfillment order, and what a late preorder owes its buyer.

::: tip At a glance
**Owns** — shipping rates, fulfillment orders (the groups of an order's lines that leave together) and shipments (what actually left, with its tracking code).
**Depends on** — [`orders`](./orders.md) for the order a fulfillment order is about, and for the stock, mail and status doors it writes through; [`inventory`](./inventory.md) for the allocation event that releases a held fulfillment order; [`products`](./products.md) for the moved-release-date event and the dates staff preview; [`shop`](./shop.md) for the currency a rate is quoted in.
**Breaks if you change** — `findShippingMethod` or `priceShipping`. The cart prices a checkout through both. `cancelRemainder` and `shippedQuantities`: [`returns`](./returns.md) reads what has shipped and cancels what has not through them.
:::

## Its neighbourhood

<!-- module-graph:delivery:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    delivery["delivery<br/><i>this module</i>"]
    cart["cart"]
    inventory["inventory"]
    orders["orders"]
    products["products"]
    returns["returns"]
    shop["shop"]
    shop_tasks["shop-tasks"]

    cart --> delivery
    returns --> delivery
    shop_tasks --> delivery
    delivery --> inventory
    delivery --> orders
    delivery --> products
    delivery --> shop
    inventory -. "inventory.backorder_allocated" .-> delivery
    orders -. "order.canceled" .-> delivery
    orders -. "order.redacted" .-> delivery
    orders -. "order.status_changed" .-> delivery
    orders -. "order.status_overridden" .-> delivery
    products -. "product.release_date_changed" .-> delivery
    products -. "product.restock_date_changed" .-> delivery
    delivery -. "fulfillment_order.canceled" .-> shop_tasks
    delivery -. "fulfillment_order.delayed" .-> shop_tasks
    delivery -. "fulfillment_order.hold_noticed" .-> shop_tasks
    delivery -. "shipment.lost" .-> shop_tasks
    delivery -. "shipment.shipped" .-> shop_tasks

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class cart,orders,products core;
    class inventory,returns,shop,shop_tasks supporting;
    class delivery centre;
```

<!-- module-graph:delivery:end -->

## Who can do what

Every rule this module declares and who holds it, role by role. The rule is what a route guard asks for; the set is what a role lists.

<!-- permissions:start -->

| Rule              | Set                  | `guest` | `unverified` | `customer` | `manager` | `warehouse` | `support` | `editor` | `moderator` | `admin` | `operator` | Credential | What it lets them do                                                                                                                                              |
| ----------------- | -------------------- | ------- | ------------ | ---------- | --------- | ----------- | --------- | -------- | ----------- | ------- | ---------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `update:Shipment` | `DeliveryManagement` | —       | —            | —          | —         | ✅          | —         | —        | —           | ✅      | —          | ✅         | Cut a shipment from a fulfillment order, record its arrival, correct its tracking code, report a parcel lost or damaged, and hold or release a fulfillment order. |
| `start:Shipment`  | `DeliveryStart`      | —       | —            | —          | ✅        | ✅          | —         | —        | —           | ✅      | —          | ✅         | Begin fulfilling a paid order — the move into `processing`, before any parcel exists to record.                                                                   |

✅ held · `own` only the caller’s own rows · ⚡c / ⚡s needs a freshly proved session (critical / sensitive) ·
Credential: ✅ when an API key can be minted with the rule (a tier without an api-keys module mints none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.yaml`, asked of the
evaluator — [Authorization](../understand/authorization.md) explains the model.

<!-- permissions:end -->

## The story

A fulfillment order and a shipment are _about_ an order. The shipped email's language comes through
`orders`' `mailBuyerOfOrder`, so this module never reads the account itself. It is sent from the
`shipment.shipped` listener, like every customer mail ([Customer mail](shop.md#customer-mail)).

**The rates are pure functions in `domain/`, and that is what makes the cart's edge cheap to
hold.** [`cart`](./cart.md) imports `findShippingMethod` and `priceShipping` directly — a real,
solid import — but never touches this module's HTTP surface or learns that a shipment record
exists: it receives vocabulary, not state, the narrowest an import can be.

::: tip What deleting this module actually costs
The shipping selector, the fulfilment records and the costs go with it. Orders simply stop carrying a
`shippingCost`. That is a clean removal, not a broken build.
:::

There is no courier simulation: goods move only when staff record it, through this module's own
doors.

Each shipping method (`domain/rates.ts`) says whether it is `tracked` — standard is untracked,
express is tracked, pickup is untracked. `tracked` means the carrier gives a code the buyer can follow. The ship door never
requires it: a parcel may leave first and get its code later, with `PATCH /delivery/shipments/{id}`.
`Shipment.awaitingTracking` is the server's answer to "tracked, still waiting for its code" (a
physical, `shipped` parcel on a tracked method with none), so a client draws one chip and staff's
digest counts the same rows.

A method may also declare `minWeight`/`maxWeight`, grams — express caps at 5000g, standard at
30000g, pickup at neither. Unlike `tracked`, this one IS enforced against the basket: `PUT /cart/shipping-method`
refuses a method whose range the real basket doesn't fit (`CART_SHIPPING_METHOD_WEIGHT`, 409). At
checkout a stored choice the basket has outgrown counts as none, and a physical basket with none is
refused (`CART_SHIPPING_METHOD_REQUIRED`, 422) — see [Checkout](./cart-checkout.md). A product with no `weight` set counts as 0g, never as a
refusal on its own account.

`requiresAddress` says whether the method needs somewhere to ship to — standard and express do,
pickup does not. `cart`'s checkout is what enforces it — see [Checkout](./cart-checkout.md).

## The two records {#the-two-records}

One order, one payment, one invoice, as many shipments as it takes. The model is Shopify's, both
layers: the **plan** (what should leave together, and when) and the **act** (what left).

Full detail: [Fulfillment orders and shipments](./delivery-records.md#the-two-records).

### The daily sweep {#the-daily-sweep}

See [Fulfillment orders and shipments](./delivery-records.md#the-daily-sweep).

### What staff do about a late order {#what-staff-do-about-a-late-order}

See [Fulfillment orders and shipments](./delivery-records.md#what-staff-do-about-a-late-order).

### The grouping rule {#the-grouping-rule}

See [Fulfillment orders and shipments](./delivery-records.md#the-grouping-rule).

### Holds {#holds}

See [Fulfillment orders and shipments](./delivery-records.md#holds).

### A short stock delivery {#a-short-stock-delivery}

See [Fulfillment orders and shipments](./delivery-records.md#a-short-stock-delivery).

### Preorders and a moved date {#preorders-and-a-moved-date}

See [Fulfillment orders and shipments](./delivery-records.md#preorders-and-a-moved-date).

### Previewing a move before it is saved {#previewing-a-move-before-it-is-saved}

See [Fulfillment orders and shipments](./delivery-records.md#previewing-a-move-before-it-is-saved).

### The preorder board {#the-preorder-board}

See [Fulfillment orders and shipments](./delivery-records.md#the-preorder-board).

### When they are made {#when-they-are-made}

See [Fulfillment orders and shipments](./delivery-records.md#when-they-are-made).

## One transaction per act {#one-transaction-per-act}

A ship, deliver, fulfil, hold, release or remainder cancel writes, together or not at all:
**the record**, **the order's summary**, **the order's status move when one is due**, **the outbox
events** — and, for a shipment, **the units leaving the shelf**. Refusals are decided before the first
write, inside the same snapshot the writes land in.

Full detail: [Cutting, shipping and delivering](./delivery-acts.md#one-transaction-per-act).

## Shipping {#shipping}

`POST /delivery/fulfillment-orders/{id}/shipments {lines?, trackingCode?}` → `201`.
`lines` omitted ships everything that remains. The order moves `processing → shipped` only when the
shipment leaves **nothing** remaining anywhere; until then it stays `processing`, and its
`fulfillmentStatus` reads `partially_fulfilled`. Refused:

Full detail: [Cutting, shipping and delivering](./delivery-acts.md#shipping).

## Delivering {#delivering}

`POST /delivery/shipments/{id}/deliver` stamps the shipment. The order moves to `delivered` when this
was the last undelivered shipment **and** nothing remains to ship, and its withdrawal clock starts from
**that** arrival — CRD Art. 9(2)(b)(i): the 14 days run from physical possession of the last good
(Commission Notice 2021/C 525/01 §5.1.2: "a single withdrawal period should apply from the day after
delivery of the last item"). One window per order, from the last good; per-shipment windows would be
shorter than the law allows.

Full detail: [Cutting, shipping and delivering](./delivery-acts.md#delivering).

## Lost in transit {#lost-in-transit}

`POST /delivery/shipments/{id}/mark-lost` (`update:Shipment`, no step-up) is for a parcel that left and
will not arrive: `{ reason: lost | damaged, note?, message? }`. **`damaged` means damaged in
transit and reported before its arrival was recorded.** Damage found after the buyer has the goods is
a [return](./returns.md), not this door. Only a `shipped` physical shipment on a `processing` or
`shipped` order can be reported (`DELIVERY_NOT_LOSABLE`).

Full detail: [Lost shipments and replacements](./delivery-lost-and-replaced.md#lost-in-transit).

### The lost parcel turns up {#the-lost-parcel-turns-up}

See [Lost shipments and replacements](./delivery-lost-and-replaced.md#the-lost-parcel-turns-up).

## Replacement after a return {#replacement-after-a-return}

A return received with `remedy: replace` ([returns](./returns.md#the-remedy-ladder)) sends the same
product again on the **same order**: no new order, invoice or revenue. It reuses a lost parcel's
machinery, in the receipt's own transaction:

Full detail: [Lost shipments and replacements](./delivery-lost-and-replaced.md#replacement-after-a-return).

## Digital fulfilment

`POST /delivery/fulfillment-orders/{id}/fulfill` is the digital door: a shipment with no tracking, born
and delivered in the same write. Refused for a physical fulfillment order (`DELIVERY_NOT_DIGITAL`);
`ship` refuses a digital one the other way (`DELIVERY_NOT_PHYSICAL`), so the two never overlap. A
digital-only order's window counts from payment (Art. 9(2)(c)).

## The status override

The admin override (`POST /orders/{id}/override-status`) stays an order-level repair, and it must not
leave the two records disagreeing. `orders` announces `order.status_overridden {orderId, from, to, at}`
through the outbox, in the override's own transaction; this module listens:

| The order was overridden to | This module                                                                                                             |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `shipped`                   | cuts a **forced** shipment of every remainder, at `at`                                                                  |
| `delivered`                 | the same, and delivers every shipment still out, with `deliveredAt = at` — the instant `withdrawUntil` was counted from |

The shipments it cuts take no stock (the override already shipped what was left of the hold) and send
no email and no webhook: nothing left that anyone recorded, which keeps the override's "no parcel, no
email". A forward override to `shipped` or `delivered` is **refused while any unit awaits stock**
(`ORDER_OVERRIDE_AWAITING_STOCK`): it would ship goods the ledger never counted out. A move to
`processing` ships nothing and is allowed.

If the fulfillment records cannot follow the override (a unit changed state in between), the listener
throws instead of dropping the refusal: the outbox retries, and a persistent failure is a dead event
(`OutboxEventsDead`, the admin `outbox-dead` bell). Until then the order reads `shipped` while a
fulfillment order is still open, so staff watch for that bell after an override.

## Cancelling what has not shipped

A cancel of the whole order is only possible while nothing has shipped; this module hears
`order.canceled` and cancels every fulfillment order. Once anything has shipped — or before, while
another fulfillment order still has units to send — what remains is cancelled **one fulfillment order
at a time**, by [`returns`](./returns.md#cancelling-what-has-not-shipped)
(a Return of `kind: cancellation`) — it moves the money, the stock and the shipping rule, and is the
only module that already reaches all of them. This module only marks the lines:
`cancelRemainder(fulfillmentOrderId, orderId, session, reason)`, called inside `returns`' own
transaction, and stores who cancelled (`cancelReason`: `buyer`, `staff`, `order`, or `found` for the owed units of a lost parcel that turned up). The
result says whether the fulfillment order was held for stock (`waitingForStock`), because then what
is given back is the preorder allowance and not shelf units.

## The order timeline

Each act writes its rows to the order's [timeline](./orders.md#the-timeline) in its own transaction
(`services/announce.ts`), beside the outbox event it already wrote.

| Row                    | Written when                                                   |
| ---------------------- | -------------------------------------------------------------- |
| `shipment_shipped`     | a shipment is cut (also a digital fulfilment)                  |
| `shipment_delivered`   | a shipment arrives                                             |
| `shipment_lost`        | staff report a shipment lost or damaged                        |
| `fulfillment_held`     | staff hold one, or a preorder group is born on hold            |
| `fulfillment_released` | staff, or an allocation of stock, release it (staff only)      |
| `remainder_canceled`   | `returns` cancels what had not shipped                         |
| `release_date_moved`   | a product's date moved and this order's expected date followed |
| `delay_notice_sent`    | the buyer was told: the date moved, or it will be missed       |

What each row carries is its variant in `OrderTimeline*` of `src/modules/orders/openapi.yaml`; never the staff note or the buyer's message.

A whole-order cancel writes no `remainder_canceled`: the order's own `canceled` row says it. The
shipment row comes first, then the order's own move that it caused (`shipped`, `delivered`). A
`remainder_canceled` row, and the `shipped` or `delivered` move the cancel completes, name the
account that made the cancel: the buyer, or the staff member acting for them.

`release_date_moved` is written by `delivery`, not `orders`: `products` announces the move and
`orders` cannot import it, while `delivery` already judges every waiting fulfillment order. A
redelivered event finds the date already followed and writes no second row. The row's `from` is the
date this order was expecting, not the product's previous date.

## Routes and events

| Route                                                      | Answers                                                                                                                                                                                |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /delivery/methods`                                    | the shipping methods and what each costs                                                                                                                                               |
| `GET /delivery/fulfillment-orders` · `/summary`            | [the preorder board](#the-preorder-board)'s two reads                                                                                                                                  |
| `GET /delivery/fulfillment-orders/restock-date-impact`     | orders a restock-date move would email, before it is saved                                                                                                                             |
| `GET /orders/{id}/fulfillment-orders` · `/shipments`       | `{ items[] }` each, every item with its own `actions`; unpaged                                                                                                                         |
| `POST /orders/{id}/process`                                | the order, `processing`                                                                                                                                                                |
| `POST /delivery/fulfillment-orders/{id}/shipments`         | `201` + `Location` + the shipment; REQUIRED `Idempotency-Key` (a retry would cut a second parcel), see [do-not-retry operations](../understand/idempotency.md#do-not-retry-operations) |
| `POST /delivery/fulfillment-orders/{id}/fulfill`           | `201` + `Location` like ship, the shipment delivered; optional `Idempotency-Key` (it takes the whole remainder, so a re-run is refused by the order's state)                           |
| `POST /delivery/fulfillment-orders/{id}/hold` · `/release` | the fulfillment order                                                                                                                                                                  |
| `PATCH /delivery/shipments/{id}`                           | the shipment, tracking added or corrected, at any time (shipped, delivered or lost)                                                                                                    |
| `POST /delivery/shipments/{id}/deliver`                    | the shipment                                                                                                                                                                           |
| `POST /delivery/shipments/{id}/mark-lost`                  | the shipment, `lost`                                                                                                                                                                   |

The key each route asks is in `src/modules/delivery/routes.ts`: the shipment doors take `update:Shipment` (`fulfill` also `start:Shipment` from `paid`), `process` takes `start:Shipment`, the reads are `display:Order`, the order's owner, or public for the methods.

Every button a client draws comes from the record's own `actions` (or `GET /returns/options`): the
frontend never re-derives a rule. Every staff door asks the key and nothing else: [no rank](shop.md#protecting-people).

`FulfillmentOrderActions.ship` and `fulfill` are true on a `paid` order only for a caller who also holds
`start:Shipment`. `ShipmentActions.update` is the tracking-code edit
and `markLost` the lost-parcel report.

| Event                                                | Public webhook                 |
| ---------------------------------------------------- | ------------------------------ |
| `shipment.shipped`                                   | yes — replaces `order.shipped` |
| `shipment.delivered`                                 | yes                            |
| `shipment.lost`                                      | yes — the reason code only     |
| `fulfillment_order.held` · `.released` · `.canceled` | no                             |
| `fulfillment_order.hold_noticed`                     | no                             |
| `fulfillment_order.delayed`                          | no                             |

The payloads are the events of the contract (`asyncapi.yaml`).

All are written through the outbox **in the act's transaction**. An order shipped in two goes fires
`shipment.shipped` twice, and the order reaching `shipped` is the last of them.

**Emails**, one per shipment: _shipped_ (its lines, the tracking line when the method carries one, and
"N more items to follow" while anything remains) when it leaves, and _delivered_ (its lines, and on
the delivery that completes the order, the date until which the buyer may withdraw) when it arrives.
Setting a tracking code (`PATCH /delivery/shipments/{id}`) mails the buyer the same shipped mail with its
own subject, only when the code actually changed; best effort, after the save. The first code of a parcel
that left without one says "your tracking code is ready"; a replacement says it changed, with an apology
for the earlier code. The audit row records the code before and after.

The code can be set at any time, delivered and lost shipments included: it is most useful later, as dispute
evidence. A digital shipment never had a carrier and refuses it with `DELIVERY_NOT_PHYSICAL`; the
shipment stores the fulfillment order's `kind` for that reason.

## Your data

A shipment and a fulfillment order are the buyer's data by way of their order: `POST /account/export`
carries a `shipments` section (lines, number, tracking, dates, and for a loss its reason, message and **staff's note**) and a `fulfillmentOrders` section
(lines, dates, hold reason, **staff's hold note**): a note a person typed about a person is that
person's data, and the record holds no staff id, so none is exported. The note is also **reaped** — `npm run job reap:delivery` unsets it once the fulfillment order has not
changed for `NODE_HOLD_NOTE_RETENTION_DAYS` (default 365), and a lost parcel's `lostNote` with it (`lostMessage` stays: it was sent to the buyer), exactly as `reap:returns` does for a return's
text ([why](orders.md#free-text-on-holds)). Lines, status and dates stay: they are the
trail.

## Configuration

| Variable                                  | Default | Meaning                                                                                                                                                       |
| ----------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_HOLD_NOTE_RETENTION_DAYS`           | `365`   | Days without a change before `reap:delivery` unsets a fulfillment order's `holdNote`                                                                          |
| `NODE_DELIVERY_UNDELIVERED_REMINDER_DAYS` | —       | Owned by [`shop-tasks`](./shop-tasks.md#configuration), which counts the undelivered parcels for the staff digest; `deliveryDigest` only receives the number. |

The undelivered count takes physical shipments still `shipped` past that age. A lost parcel, a delivered
one and a digital fulfillment are all left out.

## The return address

The return address is [`shop`'s](./shop.md), not this module's: the placed-order email must name
where goods go. `GET /shop` serves it as `returnAddress` (beside `shipToCountries`), and
[`returns`](./returns.md) names it in the approval notice.

The same module answers "what would standard delivery have cost?" (`cheapestStandardShipping`,
`domain/rates.ts`): a withdrawal refunds delivery only up to that, and `pickup` — collection, not
delivery — never counts, which `requiresAddress: false` already says.

## Moved here from the shared pages

What the shop said in the shared pages that is about this module. Each part names its source page, which now carries the text every tier shares.

### From `understand/security.md`

Neither is the whole story, because a delivered code lives on the user document and outlives the
challenge it was sent for. Its own attempt ceiling is what closes that, and a ceiling only counts
if a miss is WRITTEN: every path that checks a code — the login challenge, the enrollment confirm,
and both removal routes — persists the spent attempt before answering, or the ceiling silently
becomes no ceiling at all.

#### Why search text is escaped before it reaches `$regex`

`$regex` with unescaped input is a remote denial of service, not a correctness nit. MongoDB
evaluates the pattern **server-side against every candidate document**, and a catastrophic
backtracking pattern costs seconds of CPU per document from a handful of characters — `(a+)+$`
against a 31-character subject takes ~45s in one engine. `POST /products/search` and

### From `understand/data-retention.md`

#### A shipment's address copy

Each shipment keeps a copy of the address it went to (`destination`, encrypted under the shipment's
own id), so redirecting the rest of an order never rewrites where an earlier parcel went. The copy
is the same personal data as the order's address, on the same clock: when retention scrubs the
order's address (`order.redacted`), `delivery` unsets every shipment's copy in answer. Lines, number,
tracking code and dates stay. The copy is in `POST /account/export`.

### From `understand/outbox.md`

#### What it guarantees

**Exactly-once is not promised.** A consumer where a duplicate does harm (stock, money, webhook
fan-out) dedupes on `meta.eventId`; a mail may repeat, see [rabbitmq.md](../understand/rabbitmq.md). `webhooks`
does: a unique `(subscriptionId, eventId)` index turns a redelivered fan-out into a no-op — see [Consumers](payments.md#writing-a-consumer).

When a change spans several records and belongs to a transaction the CALLER already owns — a shipment
writes the shipment, the units leaving the shelf, the order's summary and its events together —
`announceWithin(session, write, announce)` is the same step without opening a transaction or waking
the relay. The owner of the transaction calls `nudgeOutbox()` after its own commit.

- `payments.transfer-instructions` and `payments.transfer-expired` (`payments/services/notify.ts`)
- `orders.purchase-hold-placed` (`orders/services/purchase-hold-records.ts`)
- `tasks.erasure-notice` (`tasks/services/personal-data.ts`)
- `stock-alerts.back-in-stock` (`stock-alerts/service.ts`)
- the tracking-code notice of `delivery.shipment-shipped` (`mailTrackingChanged` in `delivery/services/notify.ts`)
- the account links, see below

### From `understand/layers-quick-map.md`

**`delivery` is the one to read first**, because it is the argument in its shortest form. Its
`domain/rates.ts` holds `findShippingMethod` and `priceShipping` (and a few siblings), and
they are what the barrel publishes besides the service — a sibling can price a shipping method without learning that shipments,
couriers or a `shipmentRepository` exist. That is what makes the export a published language rather
than a handle on this module's storage, and it is why the number `cart`'s checkout freezes onto an
order can never disagree with the number `GET /delivery/methods` quotes: there is one function, and
both call it.

### From `understand/email-and-rendering.md`

**`delivers` is what production code asks** instead of naming a transport: "does mail sent through
you reach a person?" The email second factor reads it through `mailDelivers`.

### From `understand/write-methods-post.md`

#### A toggle is a pair of actions

- `assign` / `unassign` a task, `place` / `lift` a purchase hold on an account (`/purchase-holds/{userId}`), `assign-role` /
  `revoke-role` on a user (the staff role; naming a different role replaces it, the last write wins).
- Each answers 200 and the resource. A repeat that finds the target state already reached is 409
  (`<RESOURCE>_ALREADY_<STATE>` or `<RESOURCE>_NOT_<STATE>`). No `Idempotency-Key`: the state
  machine refuses the repeat.
- A direction whose body names a value (assign to X, place a hold until D) treats "the same value
  already in force" as that repeat; its `actions` flag stays true, and the client hides the control
  for the value in force. A body-less direction's flag is false once its state is reached.
- PUT/DELETE sub-paths stay for what writes a value or names a thing: a line, a body-less pointer,
  a pending request its owner discards, a value of the parent (`…/shipping-address`,
  `/cart/shipping-method`, `…/cover`), the `/hard` delete.
- A toggle with no direction of its own is a field of PUT/PATCH (`Product.active`).

### From `understand/write-methods.md`

**Offer a PUT only when the body can be the whole resource.** A route that changes part of a
bigger record is a PATCH alone (`PATCH /delivery/shipments/{id}` changes only the tracking code),
never a PUT that clears the rest.

The same spelling is the house query rule for a soft delete: `deletedAt: null`, never
`deletedAt: { $exists: false }`, so a permission rule and a repository filter read alike
(`products`' `PUBLIC_SCOPE` follows it). The rule is limited to `deletedAt` and permission
conditions: other fields legitimately ask `$exists` (`lockedUntil`, `supersededAt`, `trackingCode`).

### From `understand/write-methods-conditional.md`

A webhook subscription's delivery bookkeeping (the failure streak, the auto-disable) writes with
`timestamps: false`, so a delivery outcome never moves the edit counter and never refuses an open
edit form.

### From `understand/defences/business-logic.md`

`src/modules/delivery/tests/unit/money-reconciliation.property.test.ts` asserts the arithmetic as a property
rather than by example, which is the only way to catch a rounding rule that is wrong only on
certain inputs.

A non-2xx tells a provider the delivery failed and it comes back harder, so only an _unverifiable_
body answers 400 — an authentic event this module simply ignores still answers 204. That is why
the signature check is the only thing allowed to refuse.

### From `build/asyncapi-workflow.md`

A module's top-level `asyncapi.yaml` IS its public event catalogue, by convention, and is shared
automatically — `observability`, `webhooks` and `notifications` qualify today. A module's OWN
queue, by contrast, lives in `asyncapi.internal.yaml` and never joins `SHARED_SECTIONS`, the same
way `workers` does; `webhooks-internal` (`worker.webhook.deliver`) and `account-internal`
(`worker.account.export`) are the examples today.

Most worker queues are shared rather than owned by a module because the email and image workers
are substrate — `src/app/workers.ts` over `src/infrastructure/adapters/queue.ts` — enqueued by
whichever domain needs one. It is the async twin of filing `GET /` under `system` in the REST
contract. A queue a single module owns outright gets its own PRIVATE section instead:
`webhooks`' `worker.webhook.deliver` and `account`'s `worker.account.export`
(`src/modules/<module>/asyncapi.internal.yaml`) are the examples today. It declares no `servers` of
its own (its channel binds to `shared/contracts/asyncapi.workers.yaml`'s `rabbitmqLocal`, so a
second declaration here would collide when the two sections merge) and is left out of
`lint:asyncapi:modules`'s glob for the same reason: it is valid only once bundled.

The INPUT differs too: only this repo's output carries the queue payload
types (`EmailJobPayload`, `ImageDigestJobPayload`, each module's own like
`WebhookDeliverJobPayload` and `AccountExportJobPayload`) and `WORKER_CHANNELS`, because only this
repo generates from the whole contract rather than the public subset.

#### RabbitMQ queue channels

- **`worker.email.send`** — email delivery jobs consumed by `src/infrastructure/adapters/email.worker.ts`
- **`worker.email.urgent`** — the same message and handler, on its own queue and consumer, for the few mails a person is waiting on (verification, password-reset, two-factor code, export-ready, account-deletion links)
- **`worker.image.digest`** — image digest jobs consumed by `src/infrastructure/adapters/image.worker.ts`

- **`worker.webhook.deliver`** — outbound webhook delivery, consumed by `webhooks`' own worker
- **`worker.account.export`** — one account's data export build, consumed by `account`'s own
  worker (`src/modules/account/asyncapi.internal.yaml`); with no broker the build runs inline after
  the `202`. See [account: data export](account.md#data-export)

### From `understand/domain-layer-folder.md`

It is a consequence of the floor, not a rule of its own. `webhooks` has a 4-state delivery status and no
transition table: its moves are atomic claims in `repository.ts`, a database concern. Its `domain/`
exists for the retry ladder and auto-disable limits (`backoff.ts`, `rules.generated.ts`) and the
event filter.

**`delivery/domain/rates.ts` is a worked example, and a good argument for the folder.** It is
a few pure functions (`findShippingMethod`, `priceShipping`, `methodFitsWeight`,
`cheapestStandardShipping`), re-exported through the module barrel: a sibling prices a shipping
method without learning that shipments, couriers or a `shipmentRepository` exist. That is what stops `cart`'s checkout and `GET /delivery/methods` from
ever quoting different numbers — there is one function and both call it — and it is a published
language rather than a handle on this module's storage, which is the distinction
[Strategic DDD](../understand/strategic-ddd.md) draws between kinds of dependency edge.

### From `understand/events-and-logging.md`

#### Why it is not a substitute for the broker

`webhooks` is the case where cross-process fan-out genuinely was needed, and it does not grow this
bus into a broker either: `webhooks/services/publish.ts` listens the same way any in-process
subscriber does, but writes a durable delivery row BEFORE it publishes to the queue — a fire-and-forget
publish that fails leaves the row `pending` for `sweep:webhook-retries` to pick up, never lost. That
durable-row-then-publish shape is the pattern to copy, not a bus grown wider. See
[AsyncAPI Workflow](../build/asyncapi-workflow.md#naming-convention) for why a channel is only
declared for something that actually travels on a wire.

### From `build/contract-fragmentation-other-bundles.md`

`observability` and `notifications` own their SSE channels because the module serving the stream
decides what it pushes down it. The `worker.email.send`/`worker.image.digest` queues are shared
because those two workers are substrate, enqueued by whichever domain needs one sent.
`worker.webhook.deliver` and `worker.account.export` are the exception: `webhooks` and `account` own
those queues outright, in a PRIVATE `asyncapi.internal.yaml` section — `backend`-scoped like the
shared queues file, but a module's, so deleting the module deletes the queue's contract along with
everything else that names it.

### From `understand/modules-graph.md`

Handlers are **awaited in registration order** within one delivery. `product.deleted` rides the
[transactional outbox](../understand/outbox.md), so the event is written with the delete and the relay
delivers it right after the commit; a handler that throws leaves the row pending and the relay
redelivers, so every handler must be idempotent. On the plain bus a throwing handler is logged and
does not fail the emitter — a listener must not roll back an operation that was already authorised.

### From `understand/redis-cache.md`

#### Queue workers

`src/infrastructure/adapters/` (email, image digest) plus the module-owned consumers (webhook delivery, account export) are a different meaning of the word.

### From `understand/tools-explained-core.md`

**In this repo.** Used for email delivery (`worker.email.send`), image digests, webhook delivery and account exports. Services publish through `enqueueEmail()` / `publishToQueue()`; consumers are registered at boot by `src/app/workers.ts` and by each module. Invoice PDFs are rendered synchronously, not queued. When RabbitMQ is not configured the queue calls fall back inline or no-op.

### From `understand/modules-tiers.md`

#### Where everything else sits

- **`infrastructure/runtime`** starts the _process's_ resources — database connection, env validation, the
  OTel SDK, signal handlers. No Express anywhere, and not a twin of the app tier's assembly steps.
- **a substrate queue consumer is `infrastructure`, not `kernel`.** Sending an email is a verb, not
  a domain, and does not stop making sense in an app with no modules — so its consumer sits beside
  the adapter it is the other half of. Only `registerWorkers()` is app-tier, because naming which
  queues this build drains is an assembly fact. A domain-owned worker belongs to its module
  instead: `webhooks`' delivery worker does, declared on its own module's manifest rather than
  `app/workers.ts`.

### From `understand/rabbitmq.md`

#### RabbitMQ

[RabbitMQ](https://www.rabbitmq.com/) is used as a message broker to offload heavy or unreliable work (emails, webhook delivery, etc.) from the request/response cycle into background queues.

#### Two processes, one image

The worker boots what a handler needs, as the web process does: every module (its event
subscriptions and the configuration check), the database, the cache, the queue, then the
translations, mail templates and the admin's copy. The consumers bind last, so a job taken in the
first second renders a sentence, not a key. It serves nothing to clients. On its own port (`NODE_WORKER_PORT`, 3010, never the API's) it
answers `GET /livez`, its container's health check, and `GET /observability/metrics`, behind the same
bearer token as the API's: two alert counters (`queue_jobs_dead_lettered_total`,
`webhook_delivery_attempts_total`) move only in the worker, so Prometheus scrapes it as the `worker` job.

#### Architecture

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 55, 'rankSpacing': 65}}}%%
flowchart LR
    API[Express handler] -->|publish| RMQ[(RabbitMQ)]
    RMQ -->|consume| Worker[Consumer process]
    Worker --> SMTP[Send email]
    Worker --> Hook[Deliver webhook]

    classDef app fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef queue fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef worker fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef outbound fill:#ede9fe,stroke:#7c3aed,color:#111827;
    class API app;
    class RMQ queue;
    class Worker worker;
    class SMTP,Hook outbound;
```

#### When the broker is down

- **Held.** The broker is configured but unreachable: the job is written to the `jobs` collection
  (`persistence/job-store.ts`) and the worker that serves its kind drains it (`job-drain.ts`) through
  the same handler and schema the broker's consumer uses. One atomic claim with a lease, a retry
  after `NODE_QUEUE_RETRY_DELAY_SECONDS`, parked as `dead` after `NODE_QUEUE_MAX_ATTEMPTS` (counted in
  `queue_jobs_dead_lettered_total`, so the same alert fires). A held job has no TTL, because "never
  dropped" would be false the day an outage outlasted one: it stays until drained, then its row is
  deleted at once, so a reset token or a two-factor code sits in the database only while undelivered.
  A dead row expires after seven days. What says nobody is draining is `HeldJobsStuck`, an alert on
  the oldest held job per channel (`queue_held_jobs`, `queue_held_jobs_oldest_age_seconds`) older than
  15 minutes. The claim's 60 s lease is renewed while a handler runs, so a long export build is not
  taken over by a second `worker-heavy` copy. The urgent mail channel has its own drain loop.
- **Inline.** No broker is configured at all (a development box, an integration test): there is no
  queue to wait on, so the caller does the work as it always did.
- **Webhooks and the work that has its own row** do not write a `jobs` row. A webhook delivery
  already is a durable row; while the broker is down the worker runs the module's `fallbackSweep`
  (`sendDueWebhookDeliveries`) and sends what is due, and the cron sweep leaves those rows alone so
  nothing is sent twice. An image digest and an account export are the exception to that rule: they
  are held like any other job, because their pending marker only says "not done", not "queued".

### From `understand/defences/denial-of-service.md`

#### Making the server do the work outward

| Attack                        | How it works                                         | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Email / SMS bombing           | unlimited resend endpoints; SMS pumping (toll fraud) | `resetRequestLimiters` on `/reset`, `credentialLimiters` on the 2FA send route (the two account resends take no secret, so they carry only a cooldown and the mailbox budget); `mfaSendLimiter` bounds outbound codes separately from guesses — `account/rate-limits.ts`. A limiter alone is not enough where a SUCCESS is the expensive call, since `skipSuccessfulRequests` means only failures spend the budget — so the re-send endpoints carry their own cooldown, and every mail to one mailbox spends a long-window budget on its canonical address; see [Email](../understand/defences/email.md#how-much-mail). SMS pumping has no surface: there is no SMS factor. |
| Notification / webhook floods | user-triggered fan-out with no quota                 | Three paths send to a user-supplied destination: webhook delivery (a subscriber's URL, behind the SSRF guard — see [SSRF](../understand/defences/ssrf.md#making-the-server-fetch)), and signup and email change (a mailbox the caller names). The mail paths are bounded per recipient by `mailRecipientLimiter` (a per-mailbox daily budget, `account/mail-budget.ts`) on top of the caller budgets.                                                                                                                                                                                                                                                                       |

### From `understand/security-rotation.md`

A delivered code (`account/two-factor/delivered-codes.ts`) is the one exception: it is never
persisted across a rotation (`DELIVERED_CODE_TTL_MS` is ten minutes), so it always signs and
verifies against `ring[0]`. A rotation mid-flight invalidates a code in transit, the same trade the
JWT rotation makes for a session mid-refresh.

### From `understand/defences/ssrf.md`

#### What the guard deliberately does not do

- **No redirect handling.** A 3xx must not be followed without re-running this same check on the
  `Location` header — the simplest correct answer, refuse every redirect outright, is the caller's
  job. `webhook-delivery.ts` does exactly that (see the "SSRF — via redirect" row above).
- **No timeout math.** The caller wraps the whole outbound attempt — this resolution included — in
  one `AbortSignal.timeout`, rather than this module owning a second timer that would need to stay
  in sync with the first.

Reuse the guard rather than writing a fresh check: the IPv6 embedding forms alone — mapped, 6to4,
Teredo — are a class of bug a hand-rolled range test gets wrong. See
[The delivery path](webhooks.md#the-delivery-path).

### From `understand/defences/email.md`

#### Mail this app sends

| Attack                       | How it works                                                   | This boilerplate                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header injection             | a newline in `subject` or `from` adds `Bcc:` or new recipients | The contact form's `subject` IS user text, and it IS concatenated into the mail's Subject — nodemailer's `mime-node` strips CR/LF from every header value, so the stop is the LIBRARY's, not this codebase's — `tasks/emails.ts#contactRequestEmail`                                                                                                                         |
| Link poisoning               | links built from the `Host` header point at the attacker       | Every link in an email is `NODE_FRONTEND_URL` plus a route and a token in the URL fragment (`#token=`) — the `Host` header is never used to build a link; analytics (`analytics/index.ts`) and OTel (`otel-sdk.ts`) read it for their own records — `account/emails.ts`. Same answer as [Host header injection](../understand/defences/injection.md#into-a-path-or-a-model). |
| Notification content leakage | order details or codes in a plaintext preview                  | The secrets an email carries are a delivered 2FA code and the token in a reset, setup, verify or restore link; each is single-use, time-boxed and spent or deleted the moment it is used — `account/two-factor/delivered-codes.ts`, `account/services/tokens.ts#spendLiveToken`                                                                                              |

### From `understand/layers.md`

#### The rulebook: one small shared kernel

| Not here                                                        | Why                                                                                  |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `checkShipLines` (delivery) and `checkRequestedLines` (returns) | Same shape, different knowledge: each module owns its "what remains". A coincidence. |

### From `understand/image-processing.md`

#### Why the writeback is conditional

- **A second upload racing the first job.** The writeback only applies when `pendingImageKey`
  still equals the job's key. A stale/duplicate delivery therefore matches nothing, and the worker
  unlinks the files it just promoted — safely, now that `promote`/`putDerivative` name a file from
  the RE-ENCODED bytes' own content hash rather than the quarantine key: a second upload is
  different content, lands under a different name, and this cleanup cannot touch it.
- **Two documents sharing byte-identical images.** The content hash alone is not enough: two
  different products uploading the exact same picture would land on the same filename, and one
  document's delete or replace would silently remove the other's still-live file. `contentStem`
  salts the hash with the owning document's id (`<ownerId>-<hash>`, or the quarantine key itself
  before the document exists yet), so identical bytes still get distinct files per owner.
- **The document being deleted mid-flight.** Same mechanism — no match, no orphaned write, files
  cleaned up.

### From `build/property-testing.md`

#### File map

| Path                                                                          | Contents                                                                        |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `src/modules/orders/tests/unit/totals.property.test.ts`                       | Arithmetic invariants, totality against hostile line items                      |
| `src/modules/delivery/tests/unit/rates.property.test.ts`                      | the free-shipping boundary, for every items total                               |
| `src/modules/delivery/tests/unit/money-reconciliation.property.test.ts`       | `orderTotal` composed with `priceShipping`, as every caller uses them           |
| `src/modules/inventory/tests/integration/ledger.property.test.ts`             | replaying a ledger reproduces the counters (real Mongo)                         |
| `src/modules/inventory/tests/integration/multi-line-reserve.property.test.ts` | `reserved` equals the open holds, `available == onHand - reserved` (real Mongo) |

### From `understand/request-flow.md`

#### What each layer does

| Layer    | Responsibility                                                                                                                                                                     |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RabbitMQ | Receives heavy async jobs (email, webhook deliveries, image digests, account exports). The HTTP handler responds immediately; a separate worker processes the job at its own pace. |

### From `understand/redis-cache-workers.md`

#### Queue workers

`src/infrastructure/adapters/` (email, image digest) plus the module-owned consumers (webhook delivery, account export) are a different meaning of the word:
those are RabbitMQ consumers, and `registerWorkers()` runs them in the **worker process**
(`src/worker.ts`), never in the web one: the API publishes, the worker takes. N workers consume
from the same queues; see [RabbitMQ](../understand/rabbitmq.md#two-processes-one-image).

### From `understand/scaling.md`

#### Configuration

| Env var            | Effect                                                                                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_WORKER_ROLE` | `standard` (default) takes mail and webhook deliveries, `heavy` takes image digests and account exports. One `worker` and one `worker-heavy` service run side by side. |

### From `understand/rabbitmq-usage.md`

#### Publishing a message

Never a string literal. `EMAIL_QUEUE` and `IMAGE_QUEUE` are aliases of `WORKER_CHANNELS.EMAIL_SEND`
and `WORKER_CHANNELS.IMAGE_DIGEST`; a module-owned queue reads its own entry off `WORKER_CHANNELS`
directly (`webhooks`' `WORKER_CHANNELS.WEBHOOK_DELIVER`) — all generated out of `asyncapi.yaml`, so
the name a producer publishes to, the name the consumer drains and the name the contract declares
are one string. A typo in a literal is not an error anywhere; it is a message on a queue nobody
reads.

## Read next

- [Cutting, shipping and delivering](./delivery-acts.md) — a deeper page of this module
- [Lost shipments and replacements](./delivery-lost-and-replaced.md) — a deeper page of this module
- [Fulfillment orders and shipments](./delivery-records.md) — a deeper page of this module
- [`orders`](./orders.md) — what a fulfillment order is about, and the summary it reads
- [`returns`](./returns.md) — what comes back, and what is cancelled before it leaves
- [Data Retention](orders.md#free-text-on-holds) — why a hold note is wiped
- [`cart`](./cart.md) — the checkout that prices a method
- [Domain Layer](../understand/domain-layer.md) — why the rates are pure functions
- [Email & PDF Rendering](../understand/email-and-rendering.md) — the shipped notification
- [Strategic DDD](../understand/strategic-ddd.md#_5-published-language-—-the-barrel) — what `published-language` buys
