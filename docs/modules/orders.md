---
type: concept
audience: [developer]
---

# orders

What a checkout produces: its status machine, its totals and its invoice link.

::: tip At a glance
**Owns** — placed orders: the line items frozen at purchase time, the status machine, and what cancelling restores.
**Depends on** — [`access`](./access.md) for who the caller is, behind the `ownOrder` audit flag, [`inventory`](./inventory.md) for the units, [`products`](./products.md) for the shape it embeds, [`shop`](./shop.md) for the currency and seller, and [`users`](./users.md) for a buyer's locale and the erase hook.
**Breaks if you change** — the `status` enum. `delivery` (status change, cancel, override), `payments` (cancel) and `invoicing` (status change) react to transitions in it, and `webhooks` relays them.
:::

## Its neighbourhood

<!-- module-graph:orders:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    orders["orders<br/><i>this module</i>"]
    account["account"]
    cart["cart"]
    delivery["delivery"]
    inventory["inventory"]
    invoicing["invoicing"]
    payments["payments"]
    products["products"]
    returns["returns"]
    shop["shop"]
    shop_tasks["shop-tasks"]
    site["site"]
    stats["stats"]
    tax_rules["tax-rules"]
    users["users"]

    cart --> orders
    delivery --> orders
    invoicing --> orders
    payments --> orders
    returns --> orders
    shop_tasks --> orders
    stats --> orders
    orders --> account
    orders --> inventory
    orders --> products
    orders --> shop
    orders --> site
    orders --> tax_rules
    orders --> users
    inventory -. "inventory.reservation_expired" .-> orders
    orders -. "order.canceled" .-> delivery
    orders -. "order.redacted" .-> delivery
    orders -. "order.status_changed" .-> delivery
    orders -. "order.status_overridden" .-> delivery
    orders -. "order.billing_corrected" .-> invoicing
    orders -. "order.status_changed" .-> invoicing
    orders -. "order.canceled" .-> payments
    orders -. "order.created" .-> payments
    orders -. "order.canceled" .-> shop_tasks
    orders -. "order.line_category_unresolved" .-> shop_tasks
    orders -. "order.purchase_hold_placed" .-> shop_tasks
    orders -. "order.tax_rate_missing" .-> shop_tasks
    orders -. "purchase_hold.review_cleared" .-> shop_tasks
    orders -. "purchase_hold.review_flagged" .-> shop_tasks

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class cart,products core;
    class delivery,inventory,invoicing,payments,returns,shop,shop_tasks,stats,tax_rules supporting;
    class account,site,users generic;
    class orders centre;
```

<!-- module-graph:orders:end -->

## Who can do what

Every rule this module declares and who holds it, role by role. The rule is what a route guard asks for; the set is what a role lists.

<!-- permissions:start -->

| Rule                  | Set                      | `guest` | `unverified` | `customer` | `manager` | `warehouse` | `support` | `editor` | `moderator` | `admin` | `operator` | Credential | What it lets them do                                                                                                                  |
| --------------------- | ------------------------ | ------- | ------------ | ---------- | --------- | ----------- | --------- | -------- | ----------- | ------- | ---------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `read:Order`          | `OrderOwn`               | —       | ✅ own       | ✅ own     | ✅ own    | ✅ own      | ✅ own    | ✅ own   | ✅ own      | ✅ own  | —          | —          | Read the caller's own orders.                                                                                                         |
| `readAll:Order`       | `OrderDisplay`           | —       | —            | —          | ✅        | ✅          | ✅        | —        | ✅          | ✅      | —          | ✅         | Read every order in the shop — the support desk and the warehouse, who help with or pack an order that is never their own.            |
| `create:Order`        | `OrderCreation`          | —       | —            | —          | ✅        | —           | —         | —        | —           | ✅      | —          | ✅         | Raise an order on someone else's behalf. Checking out is not this key.                                                                |
| `updateAll:Order`     | `OrderEditing`           | —       | —            | —          | ✅        | —           | —         | —        | ✅          | ✅      | —          | ✅         | Move an order along its status path.                                                                                                  |
| `deleteAll:Order`     | `OrderRemoval`           | —       | —            | —          | ✅        | —           | —         | —        | —           | ✅      | —          | ✅         | Remove an order.                                                                                                                      |
| `override:Order`      | `OrderOverride`          | —       | —            | —          | —         | —           | —         | —        | —           | ✅ ⚡c  | —          | —          | Skip the normal lifecycle gate to force a delivery move, or correct a status by hand, with a recorded reason.                         |
| `export:Order`        | `OrderExport`            | —       | —            | —          | ✅ ⚡s    | —           | —         | —        | —           | ✅ ⚡s  | —          | —          | Take every order out of the shop as a CSV file, customer emails included. An API key cannot use it, since its step-up needs a person. |
| `read:PurchaseHold`   | `PurchaseHoldDisplay`    | —       | —            | —          | —         | —           | ✅        | —        | ✅          | ✅      | —          | ✅         | See which accounts are held and which the shop flagged for review.                                                                    |
| `update:PurchaseHold` | `PurchaseHoldManagement` | —       | —            | —          | —         | —           | —         | —        | ✅          | ✅      | —          | ✅         | Pause someone's checkout, or lift the pause.                                                                                          |

✅ held · `own` only the caller’s own rows · ⚡c / ⚡s needs a freshly proved session (critical / sensitive) ·
Credential: ✅ when an API key or a personal token can hold the rule, ✅ not `kind` when that kind cannot, — when none can (a tier without a credential module makes none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.generated.yaml`, asked of the
evaluator — [Authorization](../understand/authorization.md) explains the model.

<!-- permissions:end -->

## The story

This is the module with the real invariants: what an order totals, which status transitions are
legal, and what cancelling gives back. If any module here ever grows a proper aggregate, it is
this one.

**An order embeds a snapshot of the catalogue row rather than referencing it.** `items` carries its
own `orderLineProductSchema` — the OpenAPI `OrderLineProduct` shape, not `Product` — populated at
purchase time from [`products`](./products.md)'s live row, so a later edit cannot rewrite the
history of an order placed last March. It is deliberately its OWN schema rather than a reuse of
the catalogue's: `active`, `purchasable`, `allowBackorder` and `restockDate` describe the shelf right
now, and an order line has no path to store any of them — the alternative is an invoice that quietly
republishes the live shelf as if it were history.

The snapshot's `title`/`description` are already RESOLVED, not the product's raw fallback-locale
column: `items[].locale` (required on `OrderItem`) freezes which language they were resolved into at
purchase time, so an order confirmation and its invoice read in the buyer's language rather than
whatever the storefront happened to be showing. Reading the order back later must reproduce exactly
that, never re-resolve against whoever is reading it now — see
[Internationalisation](../understand/i18n.md#tier-3-user-authored-content).

The snapshot also freezes what a preorder promised: `preorder: true` and the `releaseDate` the
buyer saw. Both are decided once at checkout and never re-derived: the date passing, or an admin moving
it, must not change what this order bought (CRD Art. 18 treats the date shown when ordering as the
agreed one), and a bank transfer may be paid a week after the order was placed.
[`delivery`](./delivery.md) groups the lines into fulfillment orders from this frozen pair, and the
hold takes the product's preorder allowance instead of a shelf unit.

The status enum is the module's public vocabulary:

| Status                  | What it means                                | Who moves it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pending`               | created, unpaid, units held                  | checkout or an admin                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `paid`                  | money taken, units committed                 | [`payments`](./payments.md) on confirm                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `processing`            | fulfilment started                           | [`delivery`](./delivery.md), reporting a recorded fulfillment-start fact (until that door exists, an admin correction)                                                                                                                                                                                                                                                                                                                                                                                                    |
| `shipped` · `delivered` | fulfilment                                   | [`delivery`](./delivery.md): `shipped` once the LAST unit has left (an order shipped in parts stays `processing` until then), `delivered` once the last shipment arrived                                                                                                                                                                                                                                                                                                                                                  |
| `canceled`              | units released, refund issued if one was due | the buyer, while it is `pending` or `paid`, or by withdrawing until something ships (once in progress, not while made-to-order goods are still to be sent); staff holding `updateAll:Order`, until something ships; the system: an expired hold, a payment that does not match the order, an erased account's unpaid order, an order whose parcels were all lost and the rest cancelled. A product hidden, taken off sale or removed afterwards does not cancel it ([why](./products.md#hiding-taking-off-sale-removing)) |

An operator's cancel (a caller holding `updateAll:Order`) asks for a fresh session first, since it
can refund or keep a paid order's money (`401 REAUTH_REQUIRED` on a stale one); the buyer's own
cancel is never prompted. Holding the key is the whole rule: there is no rank, so an operator
cancels a staff member's order, or their own, like anyone's.

### The cancel doors

Cancelling has one door per reason, over one private `cancel` and one table of causes
(`CANCEL_CAUSES` in `services/cancel.ts`). The reason is a value the caller states by choosing a
door, never inferred from which argument was left out. The table decides the lifecycle column the
move is read from, the mail, the analytics event name and whether the caller picks the refund.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 25, 'rankSpacing': 40}}}%%
flowchart LR
    R["POST /orders/{id}/cancel"] --> D1["cancelOnRequestById"]
    W["returns: a withdrawal"] --> D2["withdrawById"]
    X["inventory: a hold timed out"] --> D3["expireReservationById"]
    E["users: an account erased"] --> D4["cancelForErasureById"]
    P["payments: a payment mismatch"] --> D5["cancelForPaymentMismatchById"]
    D1 -->|"updateAll:Order held?"| C["private cancel(id, cause)"]
    D2 --> C
    D3 --> C
    D4 --> C
    D5 --> C
    C --> T["CANCEL_CAUSES<br/><i>column, mail, analytics, refund rule</i>"]
    T --> M["one transaction: status, stock,<br/>order.canceled { refund }"]
```

| Door                           | Cause                 | Column     | Buyer is mailed        | Refund                                |
| ------------------------------ | --------------------- | ---------- | ---------------------- | ------------------------------------- |
| `cancelOnRequestById`          | `customer`            | customer   | the cancelled notice   | always                                |
| `cancelOnRequestById`          | `operator`            | admin      | the cancelled notice   | the operator's `refund`, default true |
| `withdrawById`                 | `withdrawal`          | withdrawal | `returns` acknowledges | always                                |
| `expireReservationById`        | `reservation_expired` | system     | the expiry notice      | whatever was paid                     |
| `cancelForErasureById`         | `erasure`             | system     | nobody                 | whatever was paid                     |
| `cancelForPaymentMismatchById` | `payment_mismatch`    | system     | nobody                 | whatever was paid                     |
| `markUndeliverable`            | `lost`                | system     | nobody                 | none: the remainder cancel refunded   |

The one door that serves two actors, `cancelOnRequestById`, resolves which inside the service: a
caller holding `updateAll:Order` is the operator. The controller never makes that decision. A new
reason is a new row and a new door.

Any of these except `paid` (`system`-only, absolute) can also be reached by an admin override with
a reason — see [Who writes the status](#who-writes-the-status) below.

::: warning Two modules reach back, and both do it through events
[`inventory`](./inventory.md) cancels an order when its hold times out (`inventory.reservation_expired`), and
this module announces `order.canceled` with the `refund` it owes, so [`payments`](./payments.md)
can open the refund from the same outbox row. Neither is an import, which is what keeps a mutually-aware pair acyclic.
The `refund` flag is the cancel's policy, for `payments` alone: the public `order.canceled` webhook
carries only `{ orderId }`, since "owed" is not "paid back", and a subscriber hears `payment.refunded`
when money actually moved.
:::

Each account reads back only its own orders; writing and soft-deleting is admin-only, and an order can be soft-deleted (hidden) only once it is `canceled`. The
`userId: 1, deletedAt: 1` index is what makes both of those cheap at once.

One scheduled job via `docker/crontab`: `npm run job reap:orders`, nightly, replaces an order's
remaining PII (email, shipping name/phone/street, notes) with placeholders once
the order's claim window has closed (a never-paid order that received no money, once canceled, a delivered one after `conformityUntil`, an undelivered paid one 540 days after `paidAt`, or after `moneyReceivedAt` when the money only landed after the cancel; [the rule](#orders-after-the-account)) — amounts, line items and dates survive, only the person is gone. An account inactive past `NODE_INACTIVE_MINIMISE_DAYS` starts the same clock through this
module's `personalData.minimise` hook, keeping its `userId`; a live, active account's orders keep
their personal fields, since order history is part of the contract
([why](#orders-kept-while-the-account-lives)). Each scrub is announced:
the sweep works in batches of 500, and a batch scrubs its orders and writes one `order.redacted`
outbox row each (`data: { orderId }`) in the same transaction, so the
[webhook](./webhooks.md) exists exactly when the scrub does (GDPR Art. 19). It fires when the data
goes, not at the erasure, which only detaches `userId`. An admin can still hard-delete an order, but only one that is `canceled` and was never paid
(`services/remove.ts`'s `remove`): the cancel owns every end-of-order effect (stock, payment intent,
`order.canceled`), so an open order answers 409 `ORDER_NOT_CANCELED` until it is cancelled. This
reap is what protects the far more common case, the order nobody ever deletes. An order that was
never paid but was handed money after its cancel (a transfer or card payment that landed late, and
its refund) refuses it too, 409 `ORDER_HAS_MONEY_HISTORY`: `payments` stamps `moneyReceivedAt`
(`markMoneyReceived`) in the settlement's own transaction, and the delete filters on it, so a
payment landing mid-delete turns it into the 409. A paid order refuses
a hard delete instead (409 `ORDER_INVOICED`), once and for as long as `paidAt` is stamped:
`invoicing` freezes a legal document from that same transition, and it must survive the order it
was issued for. The refusal does not trust the document the caller read: the hard delete is one
`deleteOne` that filters on `status: canceled` and `paidAt: null`, so a settlement or a reopen
that commits in between turns it into the matching 409. Restoring a soft delete of an order that is
not hidden answers 409 `ORDER_NOT_DELETED`; `actions.restore` says when it would be accepted.

## When the account is erased

A hard delete of an account runs `orders`' `personalData.erase` hook inside the erasure
transaction. Two things happen to the account's orders, by whether the buyer ever paid:

| Order                                           | What erasure does                                                                      |
| ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| Paid (`paidAt` set), in any status              | Detached (`userId` unset) and scheduled for scrubbing, nothing else: it is the invoice |
| Never paid (`paidAt` unset) and still `pending` | Detached, due for scrubbing at once, **and cancelled**                                 |

```mermaid
sequenceDiagram
    participant U as users (hard delete)
    participant O as orders (erase hook)
    participant S as cancelForErasureById
    U->>O: erase(userId, session)
    O->>O: read the never-paid pending ids, then detach
    O-->>U: a cancel to run after the commit
    U->>U: commit the transaction
    U->>S: cancel each order as the system
    S->>S: release the stock hold
    S->>S: order.canceled, so payments cancels the open intent
```

The cancel is the system's own (`cancelForErasureById`, the lifecycle column the reservation
sweep's expiry uses), so it releases the hold and, through `order.canceled`, cancels the payment
intent. It runs after the commit because it
moves stock and talks to a provider, neither of which a rolled-back erasure could undo. It sends
no mail: the address belongs to an account that no longer exists. A failed cancel is logged and
never undoes the erasure; the sweep still cancels it when the hold times out (up to 168 hours for
a bank transfer).

## Creating an order {#creating-an-order}

Every order, whoever makes it, is written through exactly one function — `placeOrder`
(`services/place.ts`): freeze the lines against the catalogue, hold the stock, allocate the order
number, write the row. A `bank_transfer` order's reference, instructions and payment are
[`payments`'](./payments.md#bank-transfer): its `order.created` listener opens them. **The hold comes before the write, deliberately**: a refused hold then writes
nothing at all — no order to roll back and no order number burned on a sale that never happened.
Everything caller-specific — payment-method validation, the open-order cap (owned by `cart`), resolving a shipping
address or method, cart pre-flight and clearing — stays with the caller; `placeOrder` only takes
what it needs to hold and write. See [Checkout](./cart-checkout.md#the-sequence) for the storefront
path in full.

Full detail: [Creating an order, exports and mails](./orders-creation-and-exports.md#creating-an-order).

## The pipeline

The status enum above, drawn. Every solid edge is someone deciding; the dotted ones are this
module announcing and a sibling reacting.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 55}}}%%
flowchart LR
    P["pending<br/><i>created · units held</i>"] -->|"payments confirms<br/>(system)"| PA["paid<br/><i>units committed</i>"]
    PA -->|"system, via<br/>delivery's process door"| PR["processing"]
    PR -->|"system: the shipment that leaves<br/>nothing remaining"| SH["shipped"]
    SH -->|"system: the last shipment arrives"| DE["delivered"]
    SH -->|"system, a backward move:<br/>a shipment is reported lost"| PR
    DE -->|"system, a backward move:<br/>a replacement under the guarantee"| PR
    PR -->|"system: every parcel lost, remainder<br/>canceled and refunded (cause lost)"| CA
    PR -->|"system: a digital fulfillment, or a<br/>remainder canceled after every<br/>shipment arrived — both moves at once"| DE
    P -.->|"buyer or admin · or an expired hold"| CA["canceled<br/><i>units released</i>"]
    PA -.->|"buyer or admin · refund due"| CA
    CA -. "order.canceled" .-> PM["payments<br/><i>refunds if one was due</i>"]

    classDef open fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef done fill:#ccfbf1,stroke:#0f766e,color:#111827;
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#111827;
    classDef peer fill:#dbeafe,stroke:#2563eb,color:#111827;
    class P,PR,SH open;
    class PA,DE done;
    class CA bad;
    class PM peer;
```

Every one of these edges is still written by `orders` alone — `delivery`, `payments` and an admin
override all ASK for a move, never assign the field themselves. See
[Order status and timeline](./orders-status-and-timeline.md#placement-and-permission) for the placement rule, the permission rule and the override.

## Who writes the status {#who-writes-the-status}

Full detail: [Order status and timeline](./orders-status-and-timeline.md#who-writes-the-status).

### The fulfilment summary {#the-fulfilment-summary}

See [Order status and timeline](./orders-status-and-timeline.md#the-fulfilment-summary).

### Status traits {#status-traits}

See [Order status and timeline](./orders-status-and-timeline.md#status-traits).

### The admin override {#the-admin-override}

See [Order status and timeline](./orders-status-and-timeline.md#the-admin-override).

## The timeline {#the-timeline}

What happened to an order, a page at a time, newest first: `GET /orders/{id}/timeline`. One append-only collection,
`orderevents`, owned by `orders` and typed as an `AppendOnlyLedger` (the stock-movement precedent).
It is its own collection because the alternatives fail: an array on the order collides with the
conditional status writes siblings make in their own transactions, the audit log expires on a
window (`NODE_AUDIT_RETENTION_DAYS`), and rebuilding from the siblings would need reads `orders` may not make.

Full detail: [Order status and timeline](./orders-status-and-timeline.md#the-timeline).

### Staff notes {#staff-notes}

See [Order status and timeline](./orders-status-and-timeline.md#staff-notes).

## The CSV export {#the-csv-export}

`GET /orders/export` answers the list's filters as one `text/csv` file, for reconciliation and the
accountant. A staff-only door, and a sharp one: the file holds every matching customer's email. Its audit row names no person, so it has no `subjectId`, and neither has a guest's order; a return's `subjectId` is the order's buyer, resolved at read time and stored only on the audit row.

Full detail: [Creating an order, exports and mails](./orders-creation-and-exports.md#the-csv-export).

## Reads other modules compose {#reads-other-modules-compose}

Full detail: [Creating an order, exports and mails](./orders-creation-and-exports.md#reads-other-modules-compose).

## The invoice {#the-invoice}

`orderNumber` is Shopify's `#1001`, not a fiscal sequence: gaps are fine, and it names this
order alone. Its year is the shop calendar's (`NODE_SHOP_TIMEZONE`), the same cut the invoice series
uses, so order `2026-x` never gets invoice `2027-y`. The actual tax invoice — a frozen document, its own numbering series, credit notes on
refund — is [`invoicing`](./invoicing.md), a module this one has no import of and no wiring for:
`invoicing` depends on `orders`, never the reverse, and reaches its own `GET /orders/{id}/invoice`
and `GET /orders/{id}/credit-notes` by sharing this module's `/orders` basePath (the same pattern
[`addresses`](./addresses.md) uses on `/account`).

Full detail: [Creating an order, exports and mails](./orders-creation-and-exports.md#the-invoice).

## The tax point {#the-tax-point}

The day the money arrived decides the VAT an order is invoiced at. `markPaid` takes that day (a card's capture time, or the day staff
recorded; `payments` gives it) and **re-rates every line** on it (`src/modules/orders/services/tax-point.ts`): each line keeps its gross, the shop absorbs
the difference, and net and VAT are re-split from the new rate. The line's VAT category follows its rate:

- a line taxed at checkout and still taxed becomes no different; a line that was 0 % and is taxed that day becomes `S` and drops its reason;
- a line taxed at checkout whose class is **0 % on the payment day** has no category to pick by itself. It keeps its checkout rate, the
  order is paid and invoiced, and `order.line_category_unresolved` (outbox, written in `markPaid`'s transaction, `lines[]` in its payload)
  opens a `tax_category_review` review for the holders of `CreditNoteIssuing`: ask the accountant which category and reason apply, fix the
  line with [the line-category action](./invoicing.md#line-category), then resolve the to-do.

A day with nothing in force is refused before the payment is written: `recordOfflinePayment` asks orders whether the order can be priced on
that day (a rate for each line's class and for `standard`, and a reason key only on the lines that stay at 0 %), and answers 422 on `receivedAt`
otherwise ([payments-offline](./payments-offline.md#the-received-day)). The category is never checked there.

An order line freezes `vatCategory` (`S`, `Z`, `E`) and, for `E`, the reason's key, wording, VATEX and Natura codes and legal reference; the order's
`taxSummary` has one row per (category, rate). The order also keeps the buyer's `invoiceRequested` and, on its billing address, the buyer IDs
(tax code, VAT number, e-invoice address), which `invoicing` freezes onto the document. The IDs are personal data: they are encrypted at rest, like the address.

## The withdrawal window {#the-withdrawal-window}

The EU right of withdrawal (Consumer Rights Directive Art. 9 and 11a) is decided here and made in
[`returns`](./returns.md#the-withdrawal-button). `orders` cannot import `returns`, `payments` or `delivery`, so what it
owns is the clock and the button:

Full detail: [Withdrawal window, purchase hold and shop identity](./orders-withdrawal-and-hold.md#the-withdrawal-window).

## Correcting the shipping address {#correcting-the-shipping-address}

`PUT /orders/{id}/shipping-address` (`updateAll:Order`) replaces where an order ships, for the case a held
`incorrect_address` fulfillment order creates: nothing else could change an address after checkout.
Shopify allows it on a partly fulfilled order too, and Solidus keeps the address a carton shipped to;
the buyer's own edit is a later, optional step.

Full detail: [Creating an order, exports and mails](./orders-creation-and-exports.md#correcting-the-shipping-address).

## Correcting the billing address {#correcting-the-billing-address}

`PUT /orders/{id}/billing-address` (`updateAll:Order`) replaces who the order is invoiced to, with an
optional buyer VAT number: the case where the buyer writes in that the name, address or VAT number
on the invoice is wrong. Unlike the shipping one it is accepted at any status, because an invoice
may already exist.

Full detail: [Creating an order, exports and mails](./orders-creation-and-exports.md#correcting-the-billing-address);
what happens to the invoice: [`invoicing`](./invoicing.md#correcting-the-buyer).

## Cancel and refund mails {#cancel-and-refund-mails}

Every cancel and every refund leaves one written trace, and each has exactly one mail (the table is in [Creating an order, exports and mails](./orders-creation-and-exports.md#cancel-and-refund-mails)).

## The own-order audit flag {#the-own-order-audit-flag}

A money step taken by the order's own buyer (a staff member who is also a customer) is allowed and
recorded: its audit row carries `ownOrder: true`. `ownOrderFlag` (`domain/own-order.ts`) builds
that metadata for `orders`, `payments` and `returns`, and `openapi.audit-logs.yaml` adds `ownOrder` to
`AuditFlag`, so `GET /audit?flag=ownOrder` filters by it. Why trust and record:
[your own money](#your-own-money).

## The purchase hold {#the-purchase-hold}

A protective pause, not a punishment: a buyer whose UNPAID orders fall through `NODE_PURCHASE_HOLD_CANCEL_COUNT`
(3) times inside `NODE_PURCHASE_HOLD_WINDOW_DAYS` (7) has their NEXT checkout answered
`409 CART_PURCHASE_HOLD`, so a person looks before a bot or a loop does damage. Every cancel is still
processed normally; the rule acts after the third is accepted.

The hold is this module's: one row per account, the staff list `GET /purchase-holds` and the two doors
`POST /purchase-holds/{userId}/place` and `/lift` behind `read:PurchaseHold` and `update:PurchaseHold`, the
nightly `reap:purchase-holds`, the buyer's mail, and the `purchaseHold` member this module adds to the
account answer ([the account socket](./account.md#account-view-socket)).

Full detail: [Withdrawal window, purchase hold and shop identity](./orders-withdrawal-and-hold.md#the-purchase-hold).

## Shop identity {#shop-identity}

The legal identity belongs to [site](./site.md#operator-identity) (`operatorIdentity()`, which
the withdrawal notice prints); the return address, the phone and who pays the return postage belong
to [shop](./shop.md). `orders` reads both. A partly-set return address counts as none.

Full detail: [Withdrawal window, purchase hold and shop identity](./orders-withdrawal-and-hold.md#shop-identity).

## Who is told {#who-is-told}

| Event                                                                          | To-do                                                             | Who                                |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------- | ---------------------------------- |
| `order.line_category_unresolved` (outbox, in `markPaid`'s transaction)         | `tax_category_review`: a taxed line was at 0 % on the payment day | the holders of `CreditNoteIssuing` |
| `order.canceled` by an operator with no refund, while the invoice still stands | `canceled_without_refund`                                         | the holders of `CreditNoteIssuing` |
| `order.tax_rate_missing` (in-process)                                          | `tax_rate_missing`                                                | the holders of `TaxRuleManagement` |

The buyer is told none of these. Staff guide: [VAT and invoices that need a person](../use-the-shop/when-something-goes-wrong-invoices-and-vat.md).

## Configuration

| Variable                                                             | Default | Meaning                                                                                                                                                                                        |
| -------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_WITHDRAWAL_PERIOD_DAYS`                                        | `30`    | Days a consumer has to withdraw. The legal 14 plus the margin in [the withdrawal window](#the-withdrawal-window) gives a floor of 21, so a smaller value is refused at read; the default is 30 |
| `NODE_ORDER_PII_DAYS_AFTER_GUARANTEE`                                | `0`     | Days after a delivered order's `conformityUntil` before `reap:orders` replaces its remaining personal data with placeholders (once the account is erased or minimised)                         |
| `NODE_ORDER_PII_DAYS_UNDELIVERED`                                    | `540`   | The same for a paid order that ended without delivery, counted from `paidAt` (or from `moneyReceivedAt` when money landed after the cancel)                                                    |
| `NODE_ORDER_EVENT_TEXT_RETENTION_DAYS`                               | `1095`  | Days after a timeline row's own instant before `reap:orders` unsets the free text staff wrote on it (an override's reason, a staff note). The row stays                                        |
| `NODE_ORDER_EXPORT_MAX_ROWS`                                         | `20000` | Most orders one `GET /orders/export` may carry. Over it: `422` `ORDER_EXPORT_TOO_LARGE`, before any byte of the file                                                                           |
| `NODE_ORDER_EXPORT_RATE_LIMIT_MAX`, `NODE_ORDER_NOTE_RATE_LIMIT_MAX` | —       | Per-account budgets: see [the rate-limit budgets](../understand/security.md#the-rate-limit-budgets)                                                                                            |
| `NODE_ADMIN_ORDER_MAX_LINES`                                         | `100`   | Most lines an admin-created order (`POST /orders`) may carry. Over it: `422` `ORDER_LINE_LIMIT_EXCEEDED`. The contract's own ceiling is 1000; a larger value has no effect                     |
| `NODE_ADMIN_ORDER_MAX_LINE_QUANTITY`                                 | `99999` | Largest quantity on one line of an admin-created order. Same refusal. The contract's ceiling is 999999                                                                                         |
| `NODE_PURCHASE_HOLD_CANCEL_COUNT`                                    | `3`     | How many of a buyer's unpaid cancels inside the window pause their checkout, and paid ones flag the account ([the purchase hold](#the-purchase-hold)). Minimum 2                               |
| `NODE_PURCHASE_HOLD_WINDOW_DAYS`                                     | `7`     | How long a cancel counts toward it                                                                                                                                                             |

This module requires `NODE_LEGAL_NAME`, `_STREET`, `_CITY`, `_ZIP` and `_COUNTRY` at boot (`site` leaves them optional): the order mails print the operator.

The VAT RATES charged against an order line are a different thing with a different owner — see
[products](./products.md#configuration); this module only freezes onto the order the rate `products`
hands it at checkout. Every getter asks its slice (`config.ts`) per call, and the slice parses once per process, so a
correction takes effect on restart.

## Libraries

`csv-stringify` is this module's alone, used by the [CSV export](#the-csv-export). See
[Package Dependencies](../reference/package-dependencies.md) for where it sits among everything else.

| Library                  | Maintained                            | What it costs you                                                                                      |
| ------------------------ | ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `csv-stringify` (chosen) | active, typed, MIT, zero dependencies | A Transform stream (so the file is never whole in memory) with `escape_formulas` built in              |
| a hand-rolled writer     | —                                     | quoting, delimiters and formula escaping are exactly the parsing `CLAUDE.md` rules out writing by hand |
| a spreadsheet library    | varies                                | binary formats, a larger tree and no stream: the file would be built in memory                         |

## The lifecycle table {#the-lifecycle-table}

**`orders/domain/lifecycle.ts` is the case where the folder holds a rule that has no other home.** It is
one table saying which status may follow which, and who may make each move. The _set_ of statuses is
not its business — `OrderStatus` is generated from `openapi.yaml`, so the values stay contract-first
— but the edges between them live here once. The cancel (`orders/services/cancel.ts`), the system
moves (`orders/services/status.ts`, `delivery`) and the admin override all read the table, which is
the whole point of a domain folder: the rule exists once and the callers ask it.

That table is built with `domain-primitives/lifecycle.ts`'s `defineLifecycle`, the same helper
`notes/domain/lifecycle.ts` uses: the module writes the events as an `as const` object and gets
`allows`, `fromOf`, `toOf`, `eventsFrom`, `reachableFrom` and `canTransition` back, with the
construction-time checks (known statuses, no self-move) done once. The module keeps its own guards
in code (`orders`' `canOverrideTo`, the digital-only rule).

## Totals {#totals}

| Kept              | Why it clears the floor                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `sumLineItems`    | Three modules — `cart`, `orders` and `returns` total through it, so a summary cannot disagree with the order it previews |
| `orderTotal`      | Every place that owes the customer one number reads it, so the order and the payment intent cannot disagree              |
| `steppedQuantity` | Frontend (the paired repo's cart quantity helpers): one caller, but a real trap — the clamp catches a double click       |
| `checkOrderLines` | Ordered reasons that map to distinct status codes and analytics labels                                                   |

`src/modules/orders/tests/unit/totals.property.test.ts` runs **each property over `TEST_PROPERTY_RUNS` generated baskets (300 by default), seeded, with no
`setupTestDb`, no `beforeAll` and no mocks** — there is nothing to set up, because the file under
test cannot reach anything. It proves things like _"a total is never `NaN`, for every possible
input"_, which is a claim about all inputs that no table of examples can make. A `NaN` total
reaches a customer as a blank price, so this is worth proving rather than spot-checking.

## VAT on an order {#vat-on-an-order}

An order freezes each line's decimal VAT rate when it is placed (`resolveTaxRate`, the shop's dated
entry for the product's class, from [`tax-rules`](./tax-rules.md)), and the **standard rate** beside them
(`standardTaxRate`, stored, never on the API). The figures an order shows (`taxAmount`, `netTotal`,
`taxSummary`) are worked out again on every read from those frozen rates, so a later rate change
never moves a placed order. The one exception is the payment itself: `markPaid` re-rates every
line on the day the money arrived ([the tax point](#the-tax-point)), keeping its gross. The standard rate is only read to
tax shipping when no shipped line has a value; see [Per-rate VAT](./invoicing.md#per-rate-vat-and-where-shipping-s-own-split-goes).

`placeOrder` checks every line's class (and the standard one) **before** it writes or holds anything.
A class with no rate in force refuses the placing: `409 CART_TAX_RATE_MISSING` at checkout,
`409 ORDER_TAX_RATE_MISSING` for a staff order, each with `details.lines`. It announces
`order.tax_rate_missing` in-process (`{ taxClasses }`); [`shop-tasks`](./shop-tasks-todos.md) opens the
to-do. `order.line_category_unresolved` is the other event this module writes about VAT, through the outbox in `markPaid`'s
transaction (`{ orderId, paidOn, lines: [{ productId, taxClass, zeroSince }] }`); `shop-tasks` opens the review `tax_category_review`
from it, naming the payment day, the day the class's 0 % entry started and "ask your accountant". Staff steps: [VAT and invoices that need a person](../use-the-shop/when-something-goes-wrong-invoices-and-vat.md).

## Order numbers {#order-numbers}

Order numbers are sequential, on purpose. Shopify numbers orders the same way. The number is a label:
access to an order is guarded by its ObjectId and by ownership, never by guessing a number.

## The staff door is `readAll:Order` {#the-staff-door}

Every signed-in account holds `read:Order`, so a guard that accepted it for the staff list would
let every customer in. The staff door asks `readAll:Order`, which no customer holds. A holder of
`readAll:Order` also passes a plain `read` check, because the ability emits the implied rule beside
it (`implies:` in `shared/authorization-keys.generated.yaml`): one query serves a customer's own rows and a
staff member's every row. A subject with no own-rows rule keeps plain `read`, so `read:Task` is
the staff door of the inbox.

## Idempotency: what was left out {#idempotency-left-out}

**What was left out, and why.** Confirming a payment, fulfilling a digital order, returns, admin
order creation and `POST /products` stay ordinary: each is refused by its own state, heals itself,
or leaves a duplicate staff can see. Shopify's mandatory list is the refund plus inventory and
location mutations only. A key on the money row itself (AWS's token-on-the-mutation) was judged more
than the case needs.

## Actions answer 200 {#actions-answer-200}

- `POST /orders/{id}/cancel`, `/restore`, `/override-status`: a state change on a
  thing that already exists. 200, with the thing as it now stands.

## What a restore can leave behind {#what-a-restore-can-leave-behind}

**What a restore can leave behind.** A never-paid order's payment attempt can outlive its 30 days by up to one backup age: the erasure's cancel bumped its `updatedAt`, and it holds no `userId`.

## How the mails are sent {#how-the-mails-are-sent}

- **A failed BUILD is a setup bug, not a failed send.** Every job boots like the app
  (`prepareJob`), so a listener in cron has the translations and templates it builds from.
- **A failed mail never fails the act.** The listener logs and swallows, and the buyer-mail
  lookup is `orders`' `mailBuyerOfOrder`. `enqueueEmail` itself never rejects, so the outbox covers
  the crash window, not a failed send.
- **The event names the cause, not the mail.** `order.canceled` carries a `cause`, and the
  listener picks the mail from the cause table in `orders/services/cancel.ts`.
- **Not every mail is a customer's.** Account links (reset, verification, deletion) answer a
  request the user is waiting on and are sent by the request.
- **Staff are told by a listener too.** `notifications` turns `task.*` events into notices and the
  main-mailbox mail (`NODE_SUPPORT_EMAIL`), see [notifications](notifications.md).

## Orders: kept while the account lives

| Situation         | What happens                                                                      | Why                                                                                                                           |
| ----------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Account is alive  | the order keeps its personal fields                                               | order history is part of the contract the customer is using (Art. 6(1)(b))                                                    |
| Account is erased | `userId` detached at once; personal fields scrubbed when the per-order clock ends | the order is evidence for a tax audit or a legal claim, never a reason to keep the street forever                             |
| Never paid        | scrubbed at once after erasure, unless money landed after the cancel              | no tax record exists, so no exemption applies; late money is clocked from `moneyReceivedAt`, as a paid order is from `paidAt` |

**What others do with a live customer's orders:** Shopify, WooCommerce and Amazon all keep order
history for as long as the account exists. None of them scrubs a live customer's orders on a timer.

**What the tax record actually needs:** the invoice, which keeps its own encrypted copy of the
billing address. Cross-border EU sales (OSS) also need the place of delivery — a country, not a
street, a phone or a note.

## Orders after the account

Once erasure or inactivity minimisation has started an order's clock, `reap:orders` scrubs the buyer
(email, both addresses with their country, notes) when the order is past its claim window. The due date
is derived on every run from the order's current fields, so an order delivered after the erasure follows
its delivery.

Full detail: [Orders after the account](../understand/data-retention-orders.md#orders-after-the-account).

## Your own money

There is no rule against handling one's own order. A staff member is a customer too, so the
permission they hold is trusted wherever they act: recording a payment by hand, refunding it,
approving and receiving a return, or cancelling the remainder of an order all work on one's own
order exactly as on anyone's.

- **The card is not the control.** A refund goes back to the card that paid, which stops a stolen
  session diverting money elsewhere. It does not stop self-dealing: on one's own order the paying
  card is one's own. The basis is a trusted role plus a record.
- **The flag catches the careless case**, not a second account or collusion. It is a review aid.

## Inactive accounts: minimise, don't delete

| Data on an inactive account | Its purpose               | On inactivity                                                                          |
| --------------------------- | ------------------------- | -------------------------------------------------------------------------------------- |
| profile, wishlist           | the account's own content | kept                                                                                   |
| saved address book          | a faster next checkout    | deleted — re-entered on the next order                                                 |
| orders' addresses and notes | showing order history     | the [claim-window clock](#orders-after-the-account) starts, as on erasure              |
| invoices                    | the tax record            | untouched ([own clock](../understand/data-retention-orders.md#invoices-the-tax-clock)) |
| return free text            | the legal-claims window   | its own clock, [here](../understand/data-retention-holds.md#free-text-on-holds)        |

## Self-deletion: a grace under one month

| While the account is locked | What happens                                                                                                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| cart, wishlist              | kept intact, restored or erased with the account                                                                                                                               |
| orders in flight            | untouched; transactional mails continue (Art. 6(1)(b)); the purge cancels the never-paid ones and detaches the paid ones ([when they are scrubbed](#orders-after-the-account)) |
| optional mails              | none (stock alerts, the note notice)                                                                                                                                           |

## A write is scoped by its own action {#a-write-is-scoped-by-its-own-action}

| Attack                           | How it works                                                                                                                         | This boilerplate                                                                                                                                                                                                                                                                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A write scoped by the read scope | warehouse can read every order, so it can cancel every order                                                                         | A write is scoped by its OWN action: the buyer's cancel and pay are owner-scoped, an operator's door needs the key — `orders/services/scope.ts`, `payments/services/scope.ts`                                                                                                                                                  |
| Handling one's own money         | a customer promoted to staff, or an administrator who ordered for themselves, records the cash, refunds or receives the return alone | Trusted and recorded, not refused: the audit row of a payment recorded by hand, of a refund (its request too, written when the record opens) and of a cancel, an approval or a receipt carries `ownOrder: true` when the caller is the buyer — `orders/domain/own-order.ts#ownOrderFlag`, [the rule](orders.md#your-own-money) |

## Writes that are not an edit {#writes-that-are-not-an-edit}

The revision counter moves wherever `updatedAt` moves, so a write that is not an editor's edit passes `timestamps: false` and touches neither (`orders/repository.ts`):

- the guarantee extension (`extendConformity`);
- the money-landed stamp (`markMoneyReceived`);
- the refund and return projection (`setProjection`);
- the fulfillment summary (`writeFulfillment`).

A status move and the anonymisation sweep ARE edits, so a stale edit form cannot restore a scrubbed email.
See [Conditional writes](../understand/write-methods-conditional.md).

## Which modules fire webhooks {#which-modules-fire-webhooks}

Each module declares its own events in `asyncapi.webhooks.yaml`: `delivery`, `orders`, `payments`, `returns`, `users` and `notes`.
`webhooks` itself only carries the shared server and headers.

## Tests that cover orders {#tests-that-cover-orders}

- `orders/tests/contract/` holds the role-branch guard for `/orders`, with an unrestricted and a scoped caller.
- The lifecycle tests in each module's `tests/contract/` and `tests/integration/` walk an order through pay, ship, deliver, refund and return over real HTTP.
- `tests/contract/ownership-contract.test.ts` and `ownership-shop.contract.test.ts` send another customer's every id and must get the answer for an id that does not exist.

## Versioned, created in two places, and where it reads {#versioned-created-and-read}

| Fact                     | Detail                                                                                                                                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versioned                | `GET /orders/{id}` sends an `ETag`; `PUT`, `PATCH`, `DELETE` and the hard delete take `If-Match`, and an order action answers the new tag (`x-versioned`). See [Conditional writes](../understand/write-methods-conditional.md) |
| `order_created`          | emitted in `services/crud.ts`, so an order an admin creates reports it like a checkout does                                                                                                                                     |
| The order line's picture | an order line stores no image: the product's picture is read live, and is `null` once the product is deleted ([The order line's picture](products.md#the-order-lines-picture))                                                  |
| `services/read.ts`       | search and the narrow reads siblings ask for; `crud.ts` is create and amend, `remove.ts` delete and restore                                                                                                                     |
| Probes                   | the owner asking for their own soft-deleted order                                                                                                                                                                               |

## Read next

- [Creating an order, exports and mails](./orders-creation-and-exports.md) — a deeper page of this module
- [Order status and timeline](./orders-status-and-timeline.md) — a deeper page of this module
- [Withdrawal window, purchase hold and shop identity](./orders-withdrawal-and-hold.md) — a deeper page of this module
- [Modules overview](./start.md) — the whole context map
- [`inventory`](./inventory.md) — where the units actually move
- [`payments`](./payments.md) — the money half of the same transition
- [Tactical DDD](../understand/tactical-ddd.md) — why this is the aggregate candidate
- [Events & Logging](../understand/events-and-logging.md) — `order.canceled` and `inventory.reservation_expired`
