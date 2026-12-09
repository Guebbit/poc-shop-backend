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
    orders -. "order.purchase_hold_placed" .-> shop_tasks
    orders -. "purchase_hold.review_cleared" .-> shop_tasks
    orders -. "purchase_hold.review_flagged" .-> shop_tasks

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class cart,products core;
    class delivery,inventory,invoicing,payments,returns,shop,shop_tasks,stats supporting;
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
| `display:Order`       | `OrderDisplay`           | —       | —            | —          | ✅        | ✅          | ✅        | —        | ✅          | ✅      | —          | ✅         | Read every order in the shop — the support desk and the warehouse, who help with or pack an order that is never their own.            |
| `create:Order`        | `OrderCreation`          | —       | —            | —          | ✅        | —           | —         | —        | —           | ✅      | —          | ✅         | Raise an order on someone else's behalf. Checking out is not this key.                                                                |
| `update:Order`        | `OrderEditing`           | —       | —            | —          | ✅        | —           | —         | —        | ✅          | ✅      | —          | ✅         | Move an order along its status path.                                                                                                  |
| `delete:Order`        | `OrderRemoval`           | —       | —            | —          | ✅        | —           | —         | —        | —           | ✅      | —          | ✅         | Remove an order.                                                                                                                      |
| `override:Order`      | `OrderOverride`          | —       | —            | —          | —         | —           | —         | —        | —           | ✅ ⚡c  | —          | —          | Skip the normal lifecycle gate to force a delivery move, or correct a status by hand, with a recorded reason.                         |
| `export:Order`        | `OrderExport`            | —       | —            | —          | ✅ ⚡s    | —           | —         | —        | —           | ✅ ⚡s  | —          | —          | Take every order out of the shop as a CSV file, customer emails included. An API key cannot use it, since its step-up needs a person. |
| `read:PurchaseHold`   | `PurchaseHoldDisplay`    | —       | —            | —          | —         | —           | ✅        | —        | ✅          | ✅      | —          | ✅         | See which accounts are held and which the shop flagged for review.                                                                    |
| `update:PurchaseHold` | `PurchaseHoldManagement` | —       | —            | —          | —         | —           | —         | —        | ✅          | ✅      | —          | ✅         | Pause someone's checkout, or lift the pause.                                                                                          |

✅ held · `own` only the caller’s own rows · ⚡c / ⚡s needs a freshly proved session (critical / sensitive) ·
Credential: ✅ when an API key can be minted with the rule (a tier without an api-keys module mints none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.yaml`, asked of the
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

| Status                  | What it means                                | Who moves it                                                                                                                                                             |
| ----------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pending`               | created, unpaid, units held                  | checkout or an admin                                                                                                                                                     |
| `paid`                  | money taken, units committed                 | [`payments`](./payments.md) on confirm                                                                                                                                   |
| `processing`            | fulfilment started                           | [`delivery`](./delivery.md), reporting a recorded fulfillment-start fact (until that door exists, an admin correction)                                                   |
| `shipped` · `delivered` | fulfilment                                   | [`delivery`](./delivery.md): `shipped` once the LAST unit has left (an order shipped in parts stays `processing` until then), `delivered` once the last shipment arrived |
| `canceled`              | units released, refund issued if one was due | admin, or an expired hold. A product hidden, taken off sale or removed afterwards does not cancel it ([why](./products.md#hiding-taking-off-sale-removing))              |

An operator's cancel (a caller holding `update:Order`) asks for a fresh session first, since it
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
    D1 -->|"update:Order held?"| C["private cancel(id, cause)"]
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
caller holding `update:Order` is the operator. The controller never makes that decision. A new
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
    P -.->|"admin · or an expired hold"| CA["canceled<br/><i>units released</i>"]
    PA -.->|"admin · refund due"| CA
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

## The withdrawal window {#the-withdrawal-window}

The EU right of withdrawal (Consumer Rights Directive Art. 9 and 11a) is decided here and made in
[`returns`](./returns.md#the-withdrawal-button). `orders` cannot import `returns`, `payments` or `delivery`, so what it
owns is the clock and the button:

Full detail: [Withdrawal window, purchase hold and shop identity](./orders-withdrawal-and-hold.md#the-withdrawal-window).

## Correcting the shipping address {#correcting-the-shipping-address}

`PUT /orders/{id}/shipping-address` (`update:Order`) replaces where an order ships, for the case a held
`incorrect_address` fulfillment order creates: nothing else could change an address after checkout.
Shopify allows it on a partly fulfilled order too, and Solidus keeps the address a carton shipped to;
the buyer's own edit is a later, optional step.

Full detail: [Creating an order, exports and mails](./orders-creation-and-exports.md#correcting-the-shipping-address).

## Correcting the billing address {#correcting-the-billing-address}

`PUT /orders/{id}/billing-address` (`update:Order`) replaces who the order is invoiced to, with an
optional buyer VAT number: the case where the buyer writes in that the name, address or VAT number
on the invoice is wrong. Unlike the shipping one it is accepted at any status, because an invoice
may already exist.

Full detail: [Creating an order, exports and mails](./orders-creation-and-exports.md#correcting-the-billing-address);
what happens to the invoice: [`invoicing`](./invoicing.md#correcting-the-buyer).

## Cancel and refund mails {#cancel-and-refund-mails}

Every cancel and every refund leaves one written trace, and each has exactly one mail:

Full detail: [Creating an order, exports and mails](./orders-creation-and-exports.md#cancel-and-refund-mails).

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

## Moved here from the shared pages

What the shop said in the shared pages that is about this module. Each part names its source page, which now carries the text every tier shares.

### From `understand/security.md`

#### Signing-key rotation

`NODE_TOKEN_ACCESS` and `NODE_TOKEN_REFRESH` are each an ordered, comma-separated **ring** of
secrets, newest first — `account/session/config.ts`'s `getAccessTokenRing`/`getRefreshTokenRing`.

### From `build/demo-profile.md`

| Route                | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /__test/emails` | Not mounted unless the mail transport is `outbox`. The emails the app "sent" since the last restore. In demo mode the mailer (`src/infrastructure/adapters/mailer.ts`) sends through the `outbox` transport (`scenarios/support/doubles/mail-outbox.ts`, a [test double](../build/test-doubles.md)), which records to memory instead of talking to SMTP, with the reset/verify token lifted out of the link and the mail's `locale` read from its data — a password-reset spec is the token in the email, or it is nothing |

```
← 200
{
  "scenario": "shop",
  "accounts": {
    "admin": {
      "email": "root@root.it",
      "password": "Demo-Admin1!",
      "totpSecret": "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP"
    },
    "user": { "email": "customer@example.com", "password": "Demo-User1!" },
    "editor": { "...": "..." },
    "moderator": { "...": "..." }
  },
  "subjects": { "order.paid": "<minted id>", "product.outOfStock": "<minted id>", "...": "..." }
}
```

Several scenario files need a piece of them: `users` seeds the accounts, `account` seeds the address
book an order ships to, `wishlist` seeds a row belonging to a person, and `flows/shop-history.ts`
signs each of them in. Reaching into `@modules/users` for that would buy a `src/`-crossing import
for what is otherwise pure data. Repeating the ids in each of those files is worse in the other
direction: a drift is a dangling reference nothing catches until a demo renders an empty page.

- **A flow is not idempotent.** Checking out twice makes two orders. Running the flows per restore
  would grow the shop every time a spec started.
- **A restore has to be cheap.** Replaying rows skips the password hashing a reseed
  pays for and the three hundred requests the flows make. A `shop` restore is around 10 ms.
- **The copy holds no spent code.** The owner's boot sign-in spends an authenticator step; the flow
  gives it back before the copy, or the first admin login in that half-minute would be a replay.
- **The flows need a listening app.** They get a throwaway loopback listener of their own
  (`scenarios/flows/loopback.ts`), opened before `NODE_PORT` is bound and closed after — so the
  readiness probe never sees a shop halfway through its own history.
- **The flows solve no challenge.** A script cannot, so the human-challenge provider is switched to
  `none` while they run (`scenarios/support/no-human-challenge.ts`) and restored after. A backend
  booted with `NODE_ANTIBOT_PROVIDER=altcha` (the frontend's antibot run) still serves the provider:
  the build is over before it listens.

So a removal only deletes. `DEFAULT_SCENARIO` is derived: `shop` while a `shop` scenario is
registered, then `furnished`, then `blank`, because a default that names a scenario that no longer
exists would be a lie. `furnished` is `shop`'s seed without its history: the access model and every
present module's fixtures, so the fallback default always seeds every present module's fixtures
(the `notes` rows and the webhook subscription included). `shop` seeds through it and then drives
its own history. A scenario that backdates what it wrote does so inside its own `drive`, so the
registry knows nothing about orders.

### From `understand/data-retention.md`

#### The rule: one clock per purpose

| GDPR article          | Says                                                               | Here it means                    |
| --------------------- | ------------------------------------------------------------------ | -------------------------------- |
| Art. 17(3)(b) and (e) | a legal obligation or a legal claim can outlive an erasure request | invoices, returns, the order row |

#### Three tiers

| Tier               | Order, as an example                                                                  |
| ------------------ | ------------------------------------------------------------------------------------- |
| Active             | full order: addresses, notes, email — shown in order history                          |
| Restricted archive | `userId` detached, the row kept, addresses still there until the per-order clock ends |
| Deleted/anonymous  | addresses and notes unset, email replaced — the accounting row stays forever          |

#### Orders: kept while the account lives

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

#### Orders after the account

Once erasure or inactivity minimisation has started an order's clock, `reap:orders` scrubs the buyer
(email, both addresses with their country, notes) when the order is past its claim window. The due date
is derived on every run from the order's current fields, so an order delivered after the erasure follows
its delivery.

Full detail: [Orders after the account](../understand/data-retention-orders.md#orders-after-the-account).

#### Free text on the order timeline

An order's [timeline](orders.md#the-timeline) holds one free-text field, `text`: the
reason a staff member gave for an override. Everything else on a row is an id, a code or a number.

Full detail: [Free text on the order timeline](../understand/data-retention-holds.md#free-text-on-the-order-timeline).

#### Free text on holds

Staff can put a fulfillment order on hold, with a reason from a closed set and an optional **note**
(`holdNote`, up to 1000 characters). The reason is a vocabulary; the note is a person typing about a
person: "customer rang twice, sounded drunk", "address looks like a reseller". That is the same shape
of risk as a return's `declineMessage`, so it gets the same treatment: an end date of its own.

#### The purchase hold

A hold is a protective pause on one account's checkout after repeated cancellations, or by hand. It
stores a reason, an end date, an optional note staff wrote for the buyer, who set it and when. The
mechanics are in [the purchase hold](orders.md#the-purchase-hold). An automatic hold lasts
at most 7 days, so a machine's decision stays temporary, and it also flags the account for a person
to look at (`flaggedAt`, a timestamp and nothing else).

**What a repeat erasure keeps.** The original erasure date, in the ledger row's own `at` and expiry. No other clock starts from an erasure: an order's PII scrub is driven by its delivery or payment dates (the `piiClockStartedAt` mark only says the scrub may run).

**What a restore can leave behind.** A never-paid order's payment attempt can outlive its 30 days by up to one backup age: the erasure's cancel bumped its `updatedAt`, and it holds no `userId`.

#### Read next

- [Data Protection](../understand/data-protection.md): what is processed, and on what basis.
- [Data retention: orders and invoices](../understand/data-retention-orders.md)
- [Data retention: accounts](../understand/data-retention-accounts.md)

### From `understand/outbox.md`

#### Using it

`announce` may hand back one announcement or a list: one change that must say two things (an
override says `order.status_changed` and `order.status_overridden`) writes both rows, in order.

- **A duplicate is accepted.** Delivery is at-least-once, so a mail can go out twice; no dedupe
  field is kept. A duplicate beats a lost mail, see [rabbitmq.md](../understand/rabbitmq.md#emails-fire-and-forget).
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

#### Poison events

Fix the consumer, then set the row back with `status: 'pending', attempts: 0, nextAttemptAt: new Date()`.
Reviving a dead row re-runs every listener of its event. `payments` skips an `order.canceled` it
already handled; a mail may repeat.
A redelivered `order.billing_corrected` issues nothing twice: `invoicing` keys the credit note on the
event id (`correctionKey`, a partial unique index), since a repeat would burn two numbers of a gap-free
series: see [`invoicing`](invoicing.md#correcting-the-buyer).
Reviving a dead invoice event (`order.status_changed` to `paid`) also issues the credit notes of the
refunds that settled meanwhile and found no invoice: see
[`invoicing`](invoicing.md#issuing-a-document). Reviving a dead `paid` event also makes the
fulfillment orders, including for an order an override already moved to `processing`.
There is deliberately no admin API: dead events are a defect to fix, not a queue to manage. `/admin`
shows the two counts and acts on none.

### From `understand/data-protection.md`

#### Processing register (Art. 30)

| Collection                                            | Personal data                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Purpose                                                                                                                     | Lawful basis (Art. 6)                                                                                      | Retention                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | What erases or anonymises it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`                                               | email, username, phone, website, profile image, `analyticsConsent` and the date it was answered, the date and text version (`NODE_TERMS_VERSION`; `GET /config` shows it as `termsVersion`) of the terms the holder accepted at signup, provider sign-in or the first password set on a staff-created account (the holder's own act, kept as contract proof under Art. 6(1)(b); not consent under Art. 7), the previous email for the 7-day undo window of an email change, the identity providers linked (provider and the provider's own subject id, an online identifier under Art. 4(1)) and the second factors armed (method and date; the secret is kept encrypted and never exported), a purchase hold while one is in force, and after it ends until the nightly sweep reduces it to the one date that restarts the count (reason, end date and any note staff wrote for the buyer; which staff member set it stays in the audit log and is never exported) | account identity and authentication; pausing checkout after repeated cancellations                                          | Contract (6.1.b); legitimate interest (6.1.f) for the purchase hold, with the Art. 22 safeguards           | until deletion, or `NODE_INACTIVE_ACCOUNT_DAYS` of no activity (disabled by default); activity = any signed-in session use (a login, a refresh, a request that is not marked passive) or an API-key use                                                                                                                                                                                                                                                                                                                                    | `DELETE /account` (self), admin `?hardDelete=true`, `npm run job reap:inactive-accounts`, and `npm run job reap:previous-emails` drops a previous email once its undo link lapses; after `NODE_INACTIVE_MINIMISE_DAYS` (1095d) of no activity the same job [minimises](#inactive-accounts-minimise-don-t-delete) the account instead of deleting it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `orders`                                              | email, `shippingAddress` and `billingAddress` (name, street, phone), `notes`, and `termsVersion` (the terms text version in force at checkout, none on a staff-placed order); the addresses and notes are AES-256-GCM at rest                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | fulfilling and evidencing a sale                                                                                            | Contract (6.1.b); tax records (6.1.c)                                                                      | row kept indefinitely (invoice); personal fields kept while the account is alive and active; once erasure or inactivity minimisation has started the clock, the buyer goes when the order's claim window closes ([rule](#orders-after-the-account)): `conformityUntil` + `NODE_ORDER_PII_DAYS_AFTER_GUARANTEE` (0d) when delivered, `paidAt` (or `moneyReceivedAt`, when money landed after the cancel) + `NODE_ORDER_PII_DAYS_UNDELIVERED` (540d) when cancelled undelivered; a never-paid order that never received money is due at once | `userId` detached immediately on erasure (kept on minimisation), and a never-paid order is cancelled (stock released); `npm run job reap:orders` replaces the email and unsets both addresses and the notes once due                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `invoices`, `creditnotes`                             | the buyer's billing address (name, street, city, zip, country) frozen at issue, encrypted at rest                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | the legal record of a sale and of each refund                                                                               | Legal obligation (6.1.c)                                                                                   | the buyer block is blanked `NODE_INVOICE_BUYER_RETENTION_YEARS` (10) years after the end of the issue year ([the tax clock](invoicing.md#invoices-the-tax-clock)); the numbered document stays; no link to the account, only to the order                                                                                                                                                                                                                                                                                                  | not erased with the account, by design; `npm run job reap:invoices` blanks the buyer block when the tax clock ends; the rendered PDF cache is cleared by `npm run job reap:invoice-pdfs` after `NODE_INVOICE_PDF_RETENTION_DAYS` (30d)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `fulfillmentorders`                                   | none directly — `orderId`, lines, status, dates, hold reason; staff's hold **note** is free text                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | deciding what leaves together, and when                                                                                     | Contract (6.1.b)                                                                                           | row tied to the owning order; the hold note unset by `npm run job reap:delivery` once the fulfillment order has not changed for `NODE_HOLD_NOTE_RETENTION_DAYS` (365d) — [why](#free-text-on-holds)                                                                                                                                                                                                                                                                                                                                        | reachable only through its order; exported through the order's `fulfillmentOrders` section with the hold note (staff's assessment of a person is that person's data; who wrote it is not exported); nothing else to scrub                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `purchaseholds`                                       | `userId`, the end date, a reason code, `setAt`, the review flag's date and the count's restart mark; a hold's `note` is free text the staff member wrote for the buyer, `setBy` the staff account (forgotten when that account is erased)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | pausing a buyer's checkout after repeated cancellations or by a person's decision, and flagging an account for staff review | Legitimate interest (6.1.f), see [the assessment](../understand/data-retention-holds.md#the-purchase-hold) | while the hold is in force; then only the count's restart mark (`resetAt`): `npm run job reap:purchase-holds` drops the note and `setBy`. The review flag until staff act                                                                                                                                                                                                                                                                                                                                                                  | the account's own row is deleted in its erasure; `setBy` is unset on every hold an erased staff member placed; exported through `POST /account/export`'s `purchaseHold` section (the hold in force and the flag, never `setBy`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `tasks`                                               | name, email, message                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | responding to a contact/support request                                                                                     | Legitimate interest (6.1.f) — often pre-account, so consent is not the basis                               | `NODE_TASKS_RETENTION_DAYS` (730d)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Mongo TTL indexes: on `closedAt` (an open system to-do never expires) and, for a visitor's message, on `createdAt`, so a forgotten one is deleted too. Notes are staff-written assessments of the person and are exported without their author. **Erased with the account** by the `tasks` hook: what it sent signed in (`subjectId`), plus what was sent under its verified address; a system task about its `user`/`export` is deleted, one about an order or payment is detached, and an erased staff member leaves assignee and note author — at the purge only, never at the lock (`tasks/module.ts`). The support mailbox (`NODE_SUPPORT_EMAIL`) holds a copy of every contact message (the mail staff reply to), outside the TTL and the delete: cleaning the mailbox is a manual step. The erasure mails the mailbox one notice with the deleted messages' `[#ref]`s, and staff follow [the support step](../use-the-shop/support.md#mailbox-after-erasure) ([retention](tasks.md#the-support-mailbox)); the privacy notice says so. An old or other address is a manual staff step |
| `returns`                                             | none directly — keyed by `orderId`, never by `userId`; the customer's own `note`, staff's `declineMessage` (the decline code is not free text), and the line snapshot                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | evidencing a consumer-rights act and its refund                                                                             | Legal obligation (6.1.c); legal claims (17.3.e)                                                            | row kept indefinitely; `note` and `declineReason` unset by `npm run job reap:returns` once the return has not changed for `NODE_RETURN_TEXT_RETENTION_DAYS` (1095d) — [why](returns.md#free-text-on-returns)                                                                                                                                                                                                                                                                                                                               | not unlinked from an account because it holds no `userId`; exported by `POST /account/export` through the order, `declineReason` included (`returns/services/personal-data.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| backups (a restic repository: database dump, uploads) | everything the database and those files hold, including accounts erased after the snapshot                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | recovering the shop from a loss or an attack                                                                                | Legitimate interest (6.1.f)                                                                                | the keep knobs: 24 hourly, 7 daily, 4 weekly, 6 monthly, so up to about six months                                                                                                                                                                                                                                                                                                                                                                                                                                                         | ageing out of the keep window; after a restore, every erasure since the snapshot is re-applied by hand ([Data retention](../understand/data-retention.md#backups-and-erasure)). Held on the second machine, encrypted client-side                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

#### Subject-request runbook (Art. 15–21)

| Right   | Article | Endpoint                                                                                                                                                                              | Who may call it          | What it does not cover                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Erasure | 17      | `DELETE /account` (self: locks at once, erased after the grace, cancel by link, sign-in or staff; **only the purge discharges Art. 17**) or admin `DELETE /users/:id?hardDelete=true` | the subject, or an admin | `orders` are anonymised on a delay (when each claim window closes), not deleted — invoices are kept for tax law; a payment's `userId` is detached at once. A **soft** delete (`hardDelete` unset) is reversible and does **not** discharge an erasure request — only `hardDelete=true` does. Contact messages are deleted with it, but their copies in the support mailbox are cleaned by hand: [the support step](../use-the-shop/support.md#mailbox-after-erasure), [retention](tasks.md#the-support-mailbox). Honoured even for a tenant's last `admin`, leaving the tenant with no administrator (`93917986`) |

Separately from the subject's own export, staff holding `export:Order` (manager, admin;
step-up gated, audited, rate-limited and row-capped) can take the order list out as a CSV carrying
each customer's email — [why that is acceptable, and how it is guarded](orders.md#the-csv-export).

The export is a background job that mails a link ([account: data export](account.md#data-export)),
built one section at a time. Each paged collection it walks (api keys, orders, tasks)
goes through the shared `readAll(fetchPage, pageSize)` helper until a short page signals done (delivery's collector instead reads its shipments for the caller's own order ids in one call), so
there is no row ceiling and no silently truncated answer. The audit trail reads by cursor instead,
so a long one costs a pass rather than a count and a skip per page.

#### Deployer's checklist

Subscribe every integration that syncs customers to `user.erased`, `user.updated` and `order.redacted` (Art. 19).

### From `understand/layers-quick-map.md`

`orders` splits into `read.ts` (search and the narrow reads siblings ask for), `crud.ts` (create and
amend), `remove.ts` (soft and hard delete, restore), `place.ts`, `status.ts`, `cancel.ts` and
`override.ts`, among others.

### From `understand/email-and-rendering.md`

#### Where the code lives

| Concern       | File                                                                                                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PDF rendering | `src/modules/invoicing/services/render.ts` — `GET /orders/{id}/invoice` and `/credit-notes/{creditNoteId}` both render through it; see [invoicing](invoicing.md) |

- **The demo profile** forces `outbox`. `GET /__test/emails` is its control surface — the paired
  e2e suite reads a password-reset token out of it — so a `.env` naming `smtp` must not quietly
  empty it.
- **A test run** is set to `log` by `tests/support/setup-environment.ts`, whatever the shell says:
  `dotenv/config` may have loaded real credentials, and a stray test would deliver actual mail
  with them. A suite that wants another names it.
- **`scenarios/apply.ts`** sets `log` for the same reason a staging box would: seeding PLACES
  orders, so every one of them wants to email a recipient the seeder invented.

#### The e2e guard

A live e2e run fires signup, reset and order mail at invented recipients. If `.env` holds real
SMTP credentials, that mail leaves the machine. So the run has its own entry point:

### From `understand/authorization.md`

#### Your own money

There is no rule against handling one's own order. A staff member is a customer too, so the
permission they hold is trusted wherever they act: recording a payment by hand, refunding it,
approving and receiving a return, or cancelling the remainder of an order all work on one's own
order exactly as on anyone's.

- **The card is not the control.** A refund goes back to the card that paid, which stops a stolen
  session diverting money elsewhere. It does not stop self-dealing: on one's own order the paying
  card is one's own. The basis is a trusted role plus a record.
- **The flag catches the careless case**, not a second account or collusion. It is a review aid.

### From `understand/idempotency.md`

#### The problem it solves

HTTP clients retry. A mobile app POSTs `/orders`, the server commits, and the connection drops
before the response arrives. The client retries — correctly, by its own lights. Two orders, one
charge each. The same happens with a load balancer's retry policy, a `fetch` wrapper with
backoff, or a user double-tapping a submit button. This is the default behaviour of every
network, not an edge case.

#### How it works

The fingerprint is the method, the **concrete** path and the canonicalised body. The path, not
the route template: two refunds of different orders share a template and an empty body, and must
not share an answer.

**What was left out, and why.** Confirming a payment, fulfilling a digital order, returns, admin
order creation and `POST /products` stay ordinary: each is refused by its own state, heals itself,
or leaves a duplicate staff can see. Shopify's mandatory list is the refund plus inventory and
location mutations only. A key on the money row itself (AWS's token-on-the-mutation) was judged more
than the case needs.

### From `understand/write-methods-post.md`

#### POST

```mermaid
flowchart TD
    P["POST"] --> C{"what does the path name?"}
    C -->|"a collection<br/>/products"| CR["create → 201 + Location"]
    C -->|"an action on one thing<br/>/orders/{id}/cancel"| AC["action → 200, the thing as it now stands"]
    C -->|"a search"| SE["search → 200"]
    CR --> R["retried with the same Idempotency-Key → same answer replayed"]
    AC --> R
```

#### Action → 200

- `POST /orders/{id}/cancel`, `/restore`, `/override-status`: a state change on a
  thing that already exists. 200, with the thing as it now stands.
- When the body answered IS the new record, it is a create (201 + `Location`). When an action
  answers the thing acted on, it may create records on the side (refunds, credit notes, override
  shipments, stock movements) and stays 200.

#### Action or field

### From `understand/write-methods.md`

#### Action → 200

- `POST /orders/{id}/cancel`, `/restore`, `/override-status`: a state change on a
  thing that already exists. 200, with the thing as it now stands.

| The URI names...                                                                                   | Sent again, it answers            | Example                                                         |
| -------------------------------------------------------------------------------------------------- | --------------------------------- | --------------------------------------------------------------- |
| one thing that no longer answers a GET                                                             | 404                               | a row, a line, a session, a link, a withdrawn order note        |
| one thing that still answers a GET, marked deleted or revoked, for the caller allowed to delete it | the same success                  | a soft-deleted product, user or order; a revoked API key        |
| a collection or a pending request                                                                  | the same success, even when empty | `DELETE /cart/items`, `/notifications`, `/account/email-change` |

A row kept with its content withdrawn but with no GET of its own (an order note) is gone: 404.

A `DELETE` is never the "already done" 409 of an action (see
[Repeating an action](tasks.md#repeating-an-action-409)). A 409 on a `DELETE` is a guard
(`ORDER_NOT_CANCELED`, `LOCALE_LANGUAGE_IS_FALLBACK`).

### From `understand/write-methods-conditional.md`

- **Who:** creates (products, users, notes, orders, cart checkout, webhook subscriptions,
  languages), restores (products, users, orders) and actions (user activation, role;
  order cancel, override, process; note publish, archive, unarchive; subscription enable,
  disable and secret rotation; language activate, deactivate; the caller's own email-change
  request, which answers what `GET /account` does).
- **How:** the controller calls `answerAsResource(response, row, uri)`: `setEtag` plus
  `Content-Location`, in the path convention `Location` uses. The body must be what a `GET` on that
  URI returns right after (§8.7); users share `toUserContract`, products `presentForCaller`.
- **The hook marks, it does not guess.** `setEtag` marks the response; on any write that is not a
  PUT, `dropUnownedValidators` removes an `ETag` that nothing marked. That is Express's byte-hash,
  which no `If-Match` accepts. On a PUT it removes every validator, whoever set it.
- **Replays:** an idempotent retry replays `ETag` and `Content-Location` and keeps the tag.
- **Not tagged:** signup and login (nothing to edit yet), a search, a delete. A POST that answers a
  row nobody can edit later answers no tag.
- **Contract:** `x-versioned: [post]` on the create's or the action's own path item. The bundler adds
  `ETag` and `Content-Location` (both required) to its 2xx, and no `If-Match` or 412. The optional
  app-level `ETag` is left off every write answer.

| Resource | Read that sends `ETag` | Writes that take `If-Match`                                           |
| -------- | ---------------------- | --------------------------------------------------------------------- |
| product  | `GET /products/{id}`   | `PUT`, `PATCH`, `DELETE /products/{id}`, `DELETE /products/{id}/hard` |
| order    | `GET /orders/{id}`     | `PUT`, `PATCH`, `DELETE /orders/{id}`, `DELETE /orders/{id}/hard`     |

### From `understand/data-retention-accounts.md`

#### Inactive accounts: minimise, don't delete

| Data on an inactive account | Its purpose               | On inactivity                                                             |
| --------------------------- | ------------------------- | ------------------------------------------------------------------------- |
| profile, wishlist           | the account's own content | kept                                                                      |
| saved address book          | a faster next checkout    | deleted — re-entered on the next order                                    |
| orders' addresses and notes | showing order history     | the [claim-window clock](#orders-after-the-account) starts, as on erasure |
| invoices                    | the tax record            | untouched ([own clock](invoicing.md#invoices-the-tax-clock))              |
| return free text            | the legal-claims window   | its own clock, below                                                      |

#### Self-deletion: a grace under one month

| While the account is locked | What happens                                                                                                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| cart, wishlist              | kept intact, restored or erased with the account                                                                                                                               |
| orders in flight            | untouched; transactional mails continue (Art. 6(1)(b)); the purge cancels the never-paid ones and detaches the paid ones ([when they are scrubbed](#orders-after-the-account)) |
| optional mails              | none (stock alerts, the note notice)                                                                                                                                           |

### From `understand/defences/business-logic.md`

#### Business logic, money and payments

What makes this page short is that the arithmetic and the transitions each live in one place:
`orders/domain` owns both, and `cart`, `payments` and `inventory` read them rather than restating
them. A rule stated twice is a rule that will disagree with itself.

Order numbers are sequential, on purpose. Shopify numbers orders the same way. The number is a label:
access to an order is guarded by its ObjectId and by ownership, never by guessing a number.

#### Read next

- [Authorization](../understand/defences/authorization.md) — the actor half of the order lifecycle
- [Data layer](../understand/defences/data-layer.md) — the conditional writes these races rely on
- [The API surface](../understand/defences/api-surface.md) — the webhook rows, from the API's side

### From `understand/analytics.md`

#### Where a business event is emitted from

**From the service that performs the operation, always.** The controller layer emits per
_route_; the service layer emits per _operation_ — and where more than one route reaches one
operation, or one route reaches an operation by more than one path, those two are not the same
set. `order_created` is the proof this rule exists for at all: for a while it fired only from the
admin-order route, and a customer completing checkout — a second path to the same fact, "an order
now exists" — created one and reported nothing. Two different routes producing the same
operation is common enough (checkout and the admin order form, a wishlist move-to-cart and a
plain add) that a controller-level emit is a coverage bet the controller cannot see itself making.

#### Consent

An explicit no (`false`) never captures, whatever the setting. With the setting on, the gate is
**opt-in**: only `true` captures, and a caller who was never asked (`undefined`) does not. With it off,
the setting lets through only who was never asked. There is deliberately no partial,
"anonymised" capture in between — an event's `properties` carry keys like `order_id` and
`product_id`, and its `traceId` joins to a trace whose audit event names the actor, so dropping
`clientIp` and forcing `distinctId` to `anonymous` would remove the labels while leaving every
join back to the person intact. It would also break the default provider: Umami keys visitors on
an IP + user-agent hash, and an event sent without `X-Forwarded-For` is attributed to the API's
own address, collapsing all such traffic onto one "visitor". If you want counts that do not
depend on consent, add a Prometheus counter next to the emit — see `docs/operate/prometheus.md`.

#### Naming

1. **Subject leads, verb closes**, and the verb is past tense — the event already happened.
   `cart_viewed`, `order_created`, `payment_succeeded`, `user_signed_up`.
2. **Singular subject = one instance. Plural = the collection.** `order_created` is one order;
   `orders_viewed` is the collection.
3. **A thing inside a thing takes a compound subject**: `<container>_<item>_<verb>`.
   `cart_item_added`, `cart_item_removed`, `wishlist_item_added`.
4. **One noun per domain.** Never two words for the same thing — the products domain is
   `product`/`products` throughout, never `catalogue`.

### From `build/asyncapi-workflow.md`

#### AsyncAPI is the async contract source of truth

- SSE channels: `observability.*` and the per-user `notifications.*`
- The webhook event catalogue (`order.*`, `payment.*`, `return.*`, ...), served by `GET /webhooks/events`
- RabbitMQ worker queues: the domainless ones (`worker.email.send`, `worker.image.digest`) plus
  each module's own (`webhooks`' `worker.webhook.deliver`, `account`'s `worker.account.export`)
- The [domain events](#domain-events) modules tell each other (`domain.*`), backend-only

#### Where to edit it

```
src/modules/<module>/asyncapi.yaml             a module's public events (observability, webhooks,
                                               notifications) — a module's own document,
                                               exactly as it carries one openapi.yaml
src/modules/<module>/asyncapi.internal.yaml    a module's own queue (webhooks, account)
src/modules/<module>/asyncapi.webhooks.yaml    a module's own webhook events, merged into the
                                               `webhooks` section (delivery, orders, payments, returns, notes)
src/modules/<module>/asyncapi.domain-events.yaml  the domain events a module emits, merged into the
                                               `domain-events` section (backend-only)
shared/contracts/asyncapi.domain-events.yaml   that section's own document: the kernel's `outbox.event_dead`
shared/contracts/asyncapi.workers.yaml         the RabbitMQ queues, which belong to no domain
shared/contracts/asyncapi.root.yaml            version, id, info, tags — no channels, no servers
```

#### Domain events {#domain-events}

| What        | Where                                                                  |
| ----------- | ---------------------------------------------------------------------- |
| Channel key | `domain.<event>`; `address` is the event's own name (`order.canceled`) |

- **It stays out of `asyncapi.public.yaml`.** The section is in `ASYNC_SECTION_ORDER` and never in `SHARED_SECTIONS`, so the frontend never receives it. A domain event is not a promise to an API client; a webhook event is, and those are `asyncapi.webhooks.yaml`.
- **The reader is tolerant.** A payload's Zod schema drops a field it does not know (an `additionalProperties: false` becomes no `.strict()` for `outbox` and `in-process` channels, as for the queues): a row written by the newer build during a rolling deploy is still read by the older one.
- **A bad row fails like a consumer would.** An unknown name, or a payload that fails its schema, makes the dispatch fail: the row is retried with backoff, then parked `dead` (an alert and an administrators' notice). Retried, not dead at once, because the retry may land on the newer build that knows the event. See [the outbox](../understand/outbox.md#using-it).
- **A closed set is declared once.** A payload field with a closed set of values `$ref`s the owning module's `openapi.yaml` schema when there is one (`OrderStatus`). Where the set is the module's own rule table, the code derives its type from the table and a compile-time check proves it against the generated enum (`REASONS_MATCH_CONTRACT` in `account/domain/revocation.ts`); `CancelCause` is simply the generated `OrderCancelCause`.
- **Adding an event** is a channel, an operation, a message and a payload in the module's fragment, a name constant in `events.ts`, then `npm run regenerate`. The compiler then knows the name and the payload everywhere.

#### Internal event names

- the prefix is the resource or namespace the contract exposes (`account`, `inventory`, `order`…): it is kept as is, even where it is a module name;
- snake_case inside each segment, never a dash (`account.sessions_revoked`, `user.setup_requested`, `user.deletion_canceled`);
- the second segment is a past participle or a reached-state word (like Stripe `invoice.overdue`).

### From `understand/defences/authorization.md`

| Attack                                         | How it works                                         | This boilerplate                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Insecure direct object reference (IDOR) / BOLA | change the id in the URL or body; no ownership check | The owner clause rides IN the read, compiled from the caller's own rules — `orders/repository.ts#findByIdScoped` and the equivalent per module, built by `kernel/access/query.ts#accessibleFilter`. The per-route proof, path and body, is `tests/contract/ownership-contract.test.ts` and `ownership-shop.contract.test.ts`: another customer's id answers exactly like a missing one |

#### Bypassing the check rather than passing it

| Attack                               | How it works                                         | This boilerplate                                                                                                                                                                                                                                                             |
| ------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Time-of-check / time-of-use (TOCTOU) | the check passes, the state changes, the action runs | Conditional writes rather than read-then-write: `updateStatusIfIn` re-asserts the precondition INSIDE the write, so a stale read cannot land a change — `orders/repository.ts#updateStatusIfIn`. See [Business logic](../understand/defences/business-logic.md#concurrency). |

#### Order and state

| Attack                       | How it works                                     | This boilerplate                                                                                                                                                                                                      |
| ---------------------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Multi-step / workflow bypass | the pay step skipped by calling confirm directly | `POST /cart/checkout` and `POST /payments/:id/confirm` both sit behind `requireFreshAuth('critical')`, so the money steps cannot be reached with a merely-valid session — `cart/routes.ts`, `payments/routes.ts`      |
| State-machine violations     | cancel after shipped, refund twice               | `ORDER_EVENTS` names every legal move with its `from` set AND the actors it belongs to, so "cancel after shipped" and "a customer marking their own order paid" are both absent events — `orders/domain/lifecycle.ts` |

### From `understand/domain-layer-folder.md`

#### Why bother

`src/modules/orders/tests/unit/totals.property.test.ts` runs **each property over `TEST_PROPERTY_RUNS` generated baskets (300 by default), seeded, with no
`setupTestDb`, no `beforeAll` and no mocks** — there is nothing to set up, because the file under
test cannot reach anything. It proves things like _"a total is never `NaN`, for every possible
input"_, which is a claim about all inputs that no table of examples can make. A `NaN` total
reaches a customer as a blank price, so this is worth proving rather than spot-checking.

#### Is this standard?

| Arriving from                     | Reaction                                          |
| --------------------------------- | ------------------------------------------------- |
| Java/Spring, .NET, Go, or any DDD | instant — `orders/domain/` is the expected layout |

#### The floor: "testable without a database" is necessary, not sufficient

The comment is the part worth keeping. `if (order.deletedAt) return …; order.deletedAt = new Date()`
with a line pointing at `hardDeleteSchema`, where the soft-delete semantics are written once for
every collection, says everything a `nextDeletionState(deletedAt, now)` said — minus an import, a
barrel line and a hop.

| Kept              | Why it clears the floor                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `sumLineItems`    | Three modules — `cart`, `orders` and `returns` total through it, so a summary cannot disagree with the order it previews |
| `orderTotal`      | Every place that owes the customer one number reads it, so the order and the payment intent cannot disagree              |
| `steppedQuantity` | Frontend (the paired repo's cart quantity helpers): one caller, but a real trap — the clamp catches a double click       |
| `checkOrderLines` | Ordered reasons that map to distinct status codes and analytics labels                                                   |

#### A 3+-state stored status almost always earns the folder

A 3+-state **stored** status almost always clears the floor, because its allowed moves are a rule: a
transition table catches real bugs a status literal scattered across services cannot.
`orders/domain/lifecycle.ts` below is the worked example. "Stored" keeps a derived status, such as
observability's `DependencyStatus`, out of it.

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

### From `understand/modules.md`

#### What a module contains

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 45}}}%%
flowchart TD
    subgraph MOD["src/modules/orders/"]
        IDX["<b>index.ts</b><br/>the public barrel"]
        MAN["<b>module.ts</b><br/>the manifest"]
        RT["routes.ts"]
        CT["controllers/*"]
        SV["service.ts"]
        RP["repository.ts"]
        MD["model.ts"]
        CN["<b>openapi.yaml</b> · probes.ts<br/>its slice of the contract"]
        DM["domain/ · events.ts · emails.ts"]
        EX["audit.ts · metrics.ts<br/>locales/"]
        TS["tests/unit · tests/contract"]
    end

    MAN --> RT
    RT --> CT
    CT --> SV
    SV --> RP
    RP --> MD
    IDX -.->|re-exports| SV
    IDX -.->|re-exports| DM
    IDX -.->|types only| MD

    classDef front fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef layer fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef side fill:#f1f5f9,stroke:#64748b,color:#111827;
    class IDX,MAN front;
    class RT,CT,SV,RP,MD,DM layer;
    class CN,EX,TS side;
```

**`module-subscriptions.test.ts` is the least obvious of these**, because the thing it catches never
fails on its own. `subscribe` is the one part of a manifest that is pure behaviour: `routes` and
`locales` are values a test can read, but a subscription only exists as the side effect
of calling a function at boot. Nothing else in the suite calls these hooks — `app.ts` does, once —
so an emptied `subscribe` body is invisible. The module still registers, still serves its routes,
still passes every other check, and simply stops reacting to the rest of the system: deleting a
product would stop emptying it out of carts and wishlists, a reservation timing out would stop
cancelling its order.

### From `build/run-locally.md`

#### Steps {#first-run}

That is the whole setup. The `app` container runs `npm run db:bootstrap` before starting the
server, so the database is indexed and seeded on first boot — you get demo products, users and
orders rather than empty lists, without asking for them. Which mongod that lands in, and what
happens on the second boot, is [Which database am I looking at?](shop.md#which-database-am-i-looking-at)
below.

#### The seeding is not repeated, and not automatic in production

`db:sync` is idempotent. The seeder is not — it builds the order book by driving real checkouts —
so it **skips a database that already holds anything** and exits 0. That is what keeps the second
`compose up` from giving the shop a second history. `npm run scenario:apply:reset` empties and
rebuilds on purpose.

What the dataset actually contains, and how the orders inside it are produced rather than written,
is [The demo profile](../build/demo-profile.md#how-a-scenario-is-built).

### From `understand/mongodb-mongoose.md`

#### TTL windows

Several collections expire rows with a TTL index: `auditlogs`, `carts`, `tasks`, the
outbox, the `jobs` fallback queue, the idempotency ledger, and collections in `account`, `orders` and `webhooks`. The
`expireAfterSeconds` of those is computed from an env var. Mongo will not modify an existing window in place: after changing one,
`npm run db:sync` replaces the index: it drops it and rebuilds it. In development and test, where `autoIndex` is on,
skipping that and just restarting **fails to boot** — Mongo refuses the conflicting options.
Production's `autoIndex` is off precisely so a restart never asks Mongo to rebuild anything; `setup`
running `db:sync` on deploy is what applies a changed window there. See
[Ops](../reference/ops.md).

### From `understand/events-and-logging.md`

#### The three properties that matter

- **Handlers run sequentially and awaited.** An emitter that depends on the effect having happened
  gets it: `emitDomainEvent` resolves once every handler has settled. Fire-and-forget would turn
  an ordering guarantee into a race. (An event on the [outbox](../understand/outbox.md), like `product.deleted`,
  is emitted by the relay after the write commits, so its emitter's response does not wait for it.)
- **A throwing handler is logged and skipped.** It stops neither the remaining handlers nor the
  emitter: a listener must not roll back an operation that was already authorised, and the emitting
  module cannot decide failure modes for code it has never heard of.
- **The payload map is generated, and each module owns its part.** A module declares its events in
  its own `asyncapi.domain-events.yaml`, so adding a domain edits no shared file; `DomainEventMap`
  is generated from all of them.

### From `build/contract-fragmentation-other-bundles.md`

#### Module-owned webhook events {#module-owned-webhook-events}

The `webhooks` section is the one section that is not complete on its own. Its file keeps the server
and the headers schema every event shares; each event is declared by the module that fires it, in
`src/modules/<module>/asyncapi.webhooks.yaml` (`delivery`, `orders`, `payments`, `returns`, `users`, `notes`).
`scripts/contracts/asyncapi-webhook-events.ts` lists the event names, and `asyncapi-section-fragments.ts` finds those files on disk and
`withSectionFragments` folds them into the section before it joins the bundle: one call, in
`asyncapi-bundles.ts`. The same collision refusal applies, so two modules claiming one event name
fail the bundle.

A payload field with a closed set of values `$ref`s the owning module's own REST schema
(`./openapi.yaml#/components/schemas/ReturnReason`) rather than copying its enum. The bundle has to
stand alone, so `withSectionFragments` copies each referenced schema into the fragment's
`components.schemas`, just before the first schema that uses it (the Zod emitter declares in order),
and points the ref at the copy. A text written next to such a `$ref` is ignored by AsyncAPI, so the
enum's own description is the one that shows.

Why: removing `orders` removes its events from the contract with no hand edit, and removing `webhooks`
leaves the fragments unmerged. The fragments are not documents (they ref the shared server), so
`lint:asyncapi:modules` skips them and `lint:asyncapi` lints the merged result.

- **Enum**: values. The owner keeps its written `enum` and adds `x-enum-from: <its own name>`; the
  appended values follow the written ones. The bundle fails on a duplicate value, and on a target
  that does not declare `x-enum-from`.
- **Enum with no written values** (`AuditFlag`): the owner writes `x-enum-from: <its own name>` and no
  `enum`, so the set is open and starts empty. With no extender the bundler drops the schema and every
  parameter that is only a `$ref` to it (`GET /audit` has no `flag` parameter), and fails the bundle on
  any other reference to it.
- **Union**: schema names the fragment declares under `components.schemas`. Each is added to the
  `oneOf`, and to the discriminator `mapping` under the value its `<propertyName>.enum` holds
  (`propertyName` is the union's own `discriminator.propertyName`). The fragment is staged into
  redocly's tree, so its refs (`../notifications/openapi.yaml#/components/schemas/X`) resolve like any
  module's and a ref that answers nothing fails the bundle; a schema name the bundle already holds is
  a collision and fails.
- **Object**: the owner declares `x-properties-from: <its own name>`; each named schema in the fragment
  is a part (`properties`, optional `required`) whose members are added to it, and the part is then
  dropped from the bundle. The bundle fails on a property two parts, or a part and the owner, both
  declare. Parts are added in module-name order after the owner's own properties, so that is the
  order a bundled object lists them in.
- AsyncAPI payload enums use the existing way to share an enum: a `$ref` into a REST contract, copied
  in and stamped `x-openapi-schema`. A `../<module>/openapi.yaml#/...` ref reaches a sibling module's file.
  A ref to an OPEN enum (one a module extends, marked `x-enum-from`) fails the bundle: the copy would be
  the owner's raw file without the extenders' values. Write the payload's values out, or `$ref` a closed enum.

#### The analytics names — owned by the module, published to no one

`ORDER_CREATED` is a fact about orders and `CART_ITEM_ADDED` one about the cart, so each
module owns its names as **ordinary TypeScript**, in `src/modules/<name>/analytics.ts`, exported as a
normal `as const` its own controllers import and augmenting the analytics port's `AnalyticsEventMap`
exactly as `audit.ts` augments `AuditActionMap`. `src/infrastructure/` stays free of domain names.

### From `understand/modules-template.md`

#### The module template

A handler file in `controllers/` starts with the HTTP method it serves (`get-`, `post-`, `put-`,
`patch-`, `delete-`), or with `update-` for a PUT + PATCH group; the subject comes before the verb
(`post-account-restore.ts`, `post-subscription-enable.ts`). A factory group may share one file
(`get-stats.ts` holds eight handlers), and a helper that is not a handler (`respond.ts`,
`send-pdf.ts`) keeps its own name. A read of the whole collection is `get-<xs>.ts` and a read of
one record is `get-<x>.ts` (`get-orders.ts` / `get-order.ts`): the pair the scaffolder writes.
Never `get-<x>-item.ts` or `get-<x>-by-id.ts`; the exported handler keeps the operationId's name.

#### The manifest

```ts
export default {
    name: 'orders',
    mounts: [{ basePath: '/orders', routes: router }],
    locales: path.join(__dirname, 'locales')
} satisfies AppModule;
```

`mounts` is optional, so a domain that owns data but no URL is an ordinary
entry rather than a special case — `access` declares none and `app/routes.ts` mounts only
what a module lists. A mount is a pair, `{ basePath, routes }`, and a module may list several:
`delivery` serves `/delivery` and also `POST /orders/{id}/process` at `/orders`; `payments` serves
`/payments` and also `POST /orders/{id}/payments`:

### From `build/concurrency-testing.md`

#### Order matters when fixing a race

Closing a race can make things worse if done in the wrong order. Adding a unique index **before** the error interpreter knows what a duplicate-key error means converts a data bug into an availability bug — a 500 on an ordinary signup, and an alert at three in the morning.

### From `build/openapi-workflow.md`

#### Request body names

Every top-level request body ends in `Request` (`RequestMultipart` for multipart). `*Input` is
only for a nested writable sub-object (`OrderLineInput`, `LocaleEntryInput`), and a body a
provider defines keeps its own name (`PaymentWebhookEvent`). A DELETE has no body: its target is
the path, and the flags ride in the query or the `/hard` form.

#### Nullable fields (OpenAPI 3.1)

A 3.1 `$ref` may carry its own `description` beside it, so a shared parameter such as `OrderIdPathParam` is referenced with a per-operation description. The generated clients keep the component's description, not the sibling one.

### From `understand/redis-cache.md`

#### No caching depends on who is asking

RFC 9111 §3.5: a shared cache must not store a response to an authenticated request unless the
response says it may be shared. `orders`, and `users`' own directory search and item read, and
`tasks` never belong here at all — each answer is specific to the caller (their own orders, an
admin's filtered queue), so a shared Redis entry is not an optimisation for them, only a store that
keeps growing for no caller but the one who filled it. Those routes mount `privateNoCache`
instead: `Cache-Control: private, no-cache` — the BROWSER may keep its own copy, but must always
revalidate before reusing it (cheap, since `app.set('etag', 'strong')` gives every GET a
conditional-request target for free), and there is no server-side entry to invalidate at all.

### From `understand/tools-explained-core.md`

**In this repo.** The primary datastore. All data (users, products, orders, carts) lives in MongoDB. Accessed only through Mongoose models and repositories, never directly from controllers.

### From `understand/modules-tiers.md`

#### The four tiers

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 55, 'rankSpacing': 60}}}%%
flowchart TD
    A["<b>src/app</b><br/>this application: assembly<br/><i>security · errors · routes · workers</i>"]
    M["<b>src/modules/*</b><br/>one domain each, top to bottom<br/><i>products · orders · account · …</i>"]
    P["<b>src/kernel</b><br/>module system + authn/authz<br/><i>registry · events · auth port · guard</i>"]
    C["<b>src/infrastructure</b><br/>substrate — never knows modules exist<br/><i>adapters · http · persistence · i18n · runtime</i>"]

    A ==> M
    M ==> P
    P ==> C
    A -.-> P
    A -.-> C
    M -.-> C

    classDef app fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef domain fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef plat fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef core fill:#ddd6fe,stroke:#7c3aed,color:#111827;
    class A app;
    class M domain;
    class P plat;
    class C core;
```

#### The `infrastructure` / `kernel` line

It also may not hold a **business rule**, even one that two modules share. That is the trap this
tier invites, because "two modules need it" feels like a reason to push something down. It is not:
the substrate is what the application runs ON, and none of it knows what an order or a price is. A
shared rule belongs to whichever domain OWNS it, exported through that module's barrel — see
`src/modules/orders/domain/totals.ts`.

The seed accounts' ids and credentials — the two demo identities `users`, `orders`, `cart` and
`wishlist` each point at — are NOT here: they are pure scenario data, owned by none of the modules
that need them, so `scenarios/accounts.ts` holds them outside `src/` entirely rather than in the
kernel. A sibling gets what it needs to name a person without taking on the shape of a user, the
same inversion as the auth port; the file's own header carries the full argument.

### From `build/contract-fragmentation.md`

#### The flow

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 45, 'rankSpacing': 55}}}%%
flowchart TD
    subgraph BE["boilerplate-node-backend  (owns the contract)"]
        H["shared/contracts/openapi.root.yaml<br/><i>preamble · shared components · the paths no module owns</i>"] --> AR["assembleRoot<br/><i>paths + tags from the fragments</i>"] --> B["redocly bundle"]
        F1["modules/products/openapi.yaml"] --> B
        F2["modules/orders/openapi.yaml"] --> B
        F3["modules/…/openapi.yaml"] --> B
        B --> ROOT["openapi.yaml<br/>gitignored, rebuilt at the repo root"]
    end

    ROOT -.->|"npm run sync:frontend<br/>(byte-identical)"| FEROOT

    subgraph FE["boilerplate-vue-frontend  (consumes it)"]
        FEROOT["openapi.yaml"] --> ORVAL[orval] --> CLIENT["contracts/rest.generated/index.ts"]
    end

    classDef frag fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef root fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef tool fill:#fef3c7,stroke:#d97706,color:#111827;
    class H,F1,F2,F3 frag;
    class ROOT,FEROOT root;
    class B,AR,ORVAL,CLIENT tool;
```

- **`GET /` — the health probe — belongs to no module.** It is the application shell answering for
  itself. It goes in a `shared` or `root` fragment alongside `components:`, not into a module.
- **`account` and `addresses` share a `basePath`.** Both mount at `/account`, and address
  operations carry the `Account` tag too — fragmenting by `basePath` still splits them correctly,
  since `addresses`' own paths (`/account/addresses*`) never overlap `account`'s.
- **`orders` and `invoicing` share a `basePath`, but NOT a tag.** Both mount at `/orders`;
  `invoicing`'s two paths (`/orders/{id}/invoice`, `/orders/{id}/credit-notes`) are tagged
  `Invoicing` rather than `Orders`, since download-a-frozen-document is a different concern from
  the order resource itself — fragmenting by `basePath` still splits the two files correctly.
- **`access` has no HTTP surface of its own** — headless by design, the one module whose manifest
  declares no `mounts`. Its `openapi.yaml` is components only (`paths: {}`):
  the abilities schemas `GET /account` carries, and the `roles` section of the data
  export. A components-only fragment owns no folder in the client collections.

### From `understand/defences/disclosure.md`

#### The response saying more than the UI shows

| Attack                    | How it works                                               | This boilerplate                                                                                                                                                                                                                         |
| ------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Excessive data exposure   | the whole document serialised; hidden fields still present | Each module serialises through its own shape rather than returning the document, and a caller's own resource is fetched already scoped to their id — `orders/repository.ts#findByIdScoped`                                               |
| Enumeration via responses | status codes, messages or timing reveal existence          | Login and reset answer the same shape whether or not the account exists; signup deliberately does not (`409` for a taken address) — see [Knowing an account exists](../understand/defences/authentication.md#knowing-an-account-exists). |

### From `understand/rabbitmq.md`

#### Emails (fire-and-forget)

Everything that sends an email calls `enqueueEmail()` from `src/infrastructure/adapters/mailer.ts`,
from a module's service (not a controller). A mail to a customer about an order, payment, shipment
or return is sent from an outbox-event listener — see [outbox.md](shop.md#customer-mail):

### From `understand/authorization-model.md`

#### The model

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 40, 'rankSpacing': 50}}}%%
flowchart TD
    accTitle: How a caller becomes an authorization decision
    accDescr: A member holds a role in one tenant, or a platform operator holds a role whose rules are about platform data. Either way the request resolves to a single caller, which resolves to one ability, which is used in three places - the route guard, the database query, and the rule set sent to the client.

    subgraph TENANT["tenant scope"]
        M["<b>Member</b>"] -->|has| RT["<b>Role</b>"]
        RT -->|lists| ST["permission sets<br/><i>OrderDisplay</i>"]
        ST -->|bundle| KT["rules<br/><i>display:Order</i>"]
    end
    subgraph PLATFORM["platform scope"]
        PO["<b>PlatformOperator</b>"] -->|has| RP["<b>Role</b>"]
        RP -->|lists| SP["permission sets<br/><i>ObservabilityDisplay</i>"]
        SP -->|bundle| KP["platform rules<br/><i>read:ObservabilitySnapshot</i>"]
    end

    KT --> C["<b>one Caller</b><br/>id · tenantId · scope · permissions"]
    KP --> C
    C --> A["<b>Ability</b><br/><i>role rules + resource conditions,<br/>resolved per request</i>"]

    A --> G["<b>route guard</b><br/><i>may I act?</i>"]
    A --> Q["<b>compiled into the query</b><br/><i>which rows?</i>"]
    A --> W["<b>packed and sent to the client</b><br/><i>what to grey out</i>"]

    classDef actor fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef key fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef core fill:#ddd6fe,stroke:#7c3aed,color:#111827;
    classDef use fill:#dcfce7,stroke:#16a34a,color:#111827;
    class M,PO,RT,RP actor;
    class ST,SP,KT,KP key;
    class C,A core;
    class G,Q,W use;
```

#### Rule, permission set, role

| Layer    | What it is                                                       | Example                          | Declared in                              |
| -------- | ---------------------------------------------------------------- | -------------------------------- | ---------------------------------------- |
| **Rule** | one `action` on one `subject`, optionally narrowed by conditions | `display:Order`, `create:Refund` | the owning module's `authorization.yaml` |

A rule's id is `<action>:<subject>` and no two rules share one. A guard asks for an action on a
subject, `requirePermission('display', 'Order')`; it never names a set or a role, and a route
never names a rule by a string made up for it.

| Plain action (the caller's own rows, or the public ones) | Staff action (every row) | Implies |
| -------------------------------------------------------- | ------------------------ | ------- |
| `read:Order`, `read:Payment`, `read:Product`             | `display`                | `read`  |

Every signed-in account holds `read:Order`, so a guard that accepted it for the staff list would
let every customer in. The staff door asks `display:Order`, which no customer holds. A holder of
`display:Order` also passes a plain `read` check, because the ability emits the implied rule beside
it (`implies:` in `shared/authorization-keys.generated.yaml`): one query serves a customer's own rows and a
staff member's every row. A subject with no own-rows rule keeps plain `read`, so `read:Task` is
the staff door of the inbox.

### From `understand/i18n.md`

#### Language tags

- **Stored.** The user's `locale`, an order line's frozen `locale`, and a registered language's
  `tag` and its entries' and translations' `locale` go through the setter. A tag it cannot parse is
  stored as written; the request validation is what answers 422, not the setter.
- **Asked.** Every "is it served?" question canonicalises its argument first (`isServedLocale`,
  `servedLocaleFor`, `hasServedDictionary`, `draftLocaleFor`), as does the resolver's locale chain.
- **Files.** A dictionary is read as `<canonical tag>.json`, so name it with the canonical casing (`pt-BR`, not `pt-br`). A mis-cased name is still found; two files that name one language refuse boot.
- **Settings.** `NODE_DEFAULT_LOCALE`, `NODE_FALLBACK_LOCALE` and `NODE_SUPPORTED_LOCALES` are read
  through the `locale` / `locales` config fields: canonicalised, and a malformed tag refuses boot.

#### One language per request

The language a request is answered in is picked **once**, and everything follows that pick: the
API's own wording, the translated text, the search, the `Content-Language` label, the language a
signup saves and the language an order snapshot freezes. The frontend's files, the backend's files
and the database records agree on it, by construction.

#### The resolve/fallback path

- **The read path** — a list or detail read overlays the caller's own negotiated locale,
  ambient via `AsyncLocalStorage` (`context.ts`), no signature threading.
- **An order-snapshot freeze** — resolves into the BUYER's locale, not the request's, so it binds
  explicitly with `runWithLocale` (the snapshot resolver in `src/modules/orders/services/`) rather than reading
  the ambient one. Once frozen onto the order line, it is never re-resolved.

### From `understand/security-rotation.md`

`NODE_TOKEN_ACCESS` and `NODE_TOKEN_REFRESH` are each an ordered, comma-separated **ring** of
secrets, newest first — `account/session/config.ts`'s `getAccessTokenRing`/`getRefreshTokenRing`.
`account/session/jwt.ts` signs every new token with `ring[0]` and stamps a `kid` header
(`account/session/key-ring.ts#keyId`, a truncated SHA-256 of the secret itself, never its index —
reordering the ring on rotation must not silently repoint an old `kid` at a different key).
Verifying looks the claimed `kid` up in the ring and checks the signature against that one member;
a `kid` naming no current member rejects as an ordinary bad token (401), not a 500 — it is a
session signed by a key this deployment has since retired, which is exactly "log in again". A ring
of one — no comma — behaves precisely as an unrotated deployment always has.

### From `build/fuzz-testing.md`

#### Spec-valid, but hostile

The same generator fills **query parameters** from each operation's `in: query` declarations —
required ones always, optional ones sometimes, an array as a repeated key. **Path parameters**
name real rows where the path says which kind: each installed module seeds its own rows (today
users, products, orders) before each operation, so `/orders/{id}/cancel` reaches the cancel rather than stopping at a 404.
A path whose resource is not seeded still gets a well-formed id nothing holds.

It also drives **one request at a time**. `create order → pay → cancel → pay again` is a real class of bug — a status check that only runs on the happy path, a reservation released twice — and nothing above can see it, because nothing above remembers the response of one request while building the next.

#### Sequences and cross-user access

- **Sequences:** the lifecycle tests in each module's `tests/contract/` and `tests/integration/`, which walk an order through pay, ship, deliver, refund and return over real HTTP.
- **Cross-user access:** `tests/contract/ownership-contract.test.ts` and `ownership-shop.contract.test.ts`. Customer B sends every id customer A owns, in the path, the body or a list filter, and must get the same answer as for an id that does not exist. The list of such ids is derived from the routes and the contract, so a route added tomorrow is caught.

### From `understand/tenancy.md`

#### 10 · What we deliberately did not build

**Pooled multi-tenancy** — one process, one database, every row tagged `tenantId`, a CASL filter on
every read. It is real work: only a few modules compile a scoped read filter today
(`products`, `orders`, `payments`, `locales`, `notes`) — every other one would need one added — and only
a few Mongoose models carry an organisation column.

**A concrete example of what "declined, not merely undone" means:** the webhooks fan-out matches
every enabled subscription against an event, unconditionally. That is correct in silo — there is
only one site's worth of subscriptions — and would be a real leak in pooled: one client's order
events delivered to every other client's webhook endpoint. Choosing silo didn't just skip writing a
filter here; it removed the need for one. Building pooled later means finding every place like this
one, not just the ones with an obvious column already sitting unused.

### From `understand/strategic-ddd-barrel.md`

    **A step exactly one other module must call** is not published in the barrel either. The owner
    gives that module a **friend file**, `src/modules/<owner>/friends/<friend>.ts`, and the
    boundaries policy lets only the module named in the file's name import it (the template
    `friends/<the importer's module>.ts` in `eslint.config.ts`). Three exist:
    `users/friends/account.ts` (`accountUserService`, everything `account` calls),
    `users/friends/orders.ts` (`withClearedAccount`, the opening of every staff act on an account)
    and `orders/friends/payments.ts` (`markPaid`). A friend file opens with why that module is the friend, and the step it carries is
    tagged `@internal` so the barrel can never re-export it. A friend uses only its friend object:
    a second policy refuses `account` the public `userService`, so a new `account`-only function can
    only be added to `accountUserService`, and making something public is a deliberate step for
    another module. Tests may reach any friend file. Not caught, on purpose: `import * as users`,
    `export *` and a dynamic `import()`.

- **The model's runtime** — the mongoose schema, its `toJSON` transform, the model object itself.
  `export type * from './model'` still publishes every type the model declares; only the values
  that touch storage stay inside.
- **The presenter FUNCTION.** `presenter.ts` (or `presenters.ts`, for a module presenting more than
  one resource shape) is the one place a Mongoose document becomes a wire shape — see
  [Modules](../understand/modules.md#the-module-template). Its RETURN TYPE leaves the barrel the same way
  the model's does, `export type * from './presenter'`; the function itself never does, in any
  form. A sibling that needs the transform asks the service for it, the same door it already goes
  through for a repository read — `orderService.withActions` is `orders/presenter.ts`'s
  `presentOrder` plus the caller's `actions` (`orders/services/actions.ts`), reached this way by `cart`, `delivery` and `payments` alike.
- **Wiring** — `routes.ts`, `controllers/`, `module.ts`, `probes.ts`, `metrics.ts`, `analytics.ts`,
  `audit.ts`. The app registers these; a sibling never calls them.
- **`factories.ts`.** A builder writes past the domain rules a service enforces — the same
  shortcut a repository export would be, offered from the test side instead. It stays reachable at
  `@modules/<name>/factories`, directly, for tests, `scenarios/`, and a module's own
  `tests/factories.ts`; the barrel is a production door, and a production import has no legitimate
  reason to reach for a test builder.

A repository export deserves more thought than a type export even so, and the asymmetry above is
worth restating in code, not just here: `OrderDocument` leaving the barrel promises a shape will not
move; a repository leaving it is a bypass of everything the owning service enforces.

### From `understand/defences/injection.md`

#### Into a database query

| Attack                           | How it works                                                               | This boilerplate                                                                                                                                                                                                                                                                                                                                          |
| -------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NoSQL injection                  | a JSON body carrying `$gt`, `$ne`, `$where`, `$regex` into a filter object | An operator object fails `z.string()` before it can reach a filter. `POST /account/login` reads `email` raw and the SERVICE parses it against `LoginBody` before querying — `infrastructure/http/controller.ts#parseBody`, `account/services/login.ts#login`                                                                                              |
| Aggregation / pipeline injection | user-controlled field names or stages reach an aggregation                 | No stage, field name or `$expr` operand is ever built from request input; the `$expr` uses (at least eight) compare stored fields to each other or to a validated number or date — `inventory/repository.ts`, `users/repository.ts`, and the `orders` and `payments` domain filters (`orders/domain/fulfillment.ts`, `payments/domain/display-status.ts`) |
| ORM / query-builder injection    | raw fragments, unsafe `where` strings, dynamic sort/order fields           | A client sort exists (`?sort=-price,title` on products, orders, users, tasks), but only through a per-repository whitelist: a field absent from `sortable` is unsortable however it is spelled, and the default is the repository's own `DEFAULT_SORT` — `infrastructure/persistence/create-repository.ts`                                                |

#### Into a protocol or a document

| Attack                  | How it works                                                   | This boilerplate                                                                                                                                                                                                                                                                                                                  |
| ----------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Email header injection  | a newline in `subject`/`from` adds `Bcc:` or new recipients    | The contact form's `subject` IS user text concatenated into the Subject — nodemailer's `mime-node` strips CR/LF from every header value, so the stop is the LIBRARY's — `tasks/emails.ts#contactRequestEmail`                                                                                                                     |
| CSV / formula injection | a cell starting with `=`, `+`, `-` or `@` executes when opened | One surface: the staff order export, which carries customer emails (`zod.email()` accepts `+cmd@example.com`). `csv-stringify` runs with `escape_formulas`, prefixing such a cell with `'`. It does not cover `\0` or the full-width `＝＋－＠`; that gap is known. The account export answers JSON — `orders/services/export.ts` |

### From `build/contract-testing.md`

- **Role branches, both sides.** `orders`' suite asserts `GET /orders/{id}` for both an unrestricted caller and a scoped one — the suite exists specifically because those two branches once returned _different shapes_ (the scoped path aggregated computed totals in, the unscoped path did a plain `findById` and didn't), and nothing before this layer crossed HTTP to notice. `authenticateAs('admin' | 'user')` covers those two; `authenticateAsRole('editor')` and friends drive any other preset role through the same HTTP surface.
- **Credential-leak guards as explicit assertions, backed by the contract as the general case.** `users`' suite keeps a hand-written `assertNoCredentials()` (checks the serialized JSON for `password` and a password hash prefix) alongside the automatic contract check. The explicit check is a readable statement of intent; the contract check is what makes it general — `openapi.yaml`'s `User` schema declares `additionalProperties: false`, so _any_ undeclared field fails, not just the two named here.

Whose rows a caller is shown is not a module file's job either. The ownership sweeps (`tests/contract/ownership-contract.test.ts`, `ownership-shop.contract.test.ts`) take every id a customer can send and aim another customer's at the route. They hold the other half for lists: every customer read with no id in its path, and every `…/search`, must be in `OWNED_LIST` with a case or in `NOT_A_LIST` with a reason (`tests/support/owned-ids.ts`), and a new one in neither fails by name. A list case seeds two rows for customer A and one for B through the spec-world seeders, reads as A, and fails if B's marker is in the answer, if A's count moved when B gained a row, if `meta.totalItems` or the pages of size 1 disagree with it, or if B's email or order number as a filter widens it. Counts, the cart, the live stream and the writes that act on "all of mine" have cases of their own. The personal-data export is a list too: `tests/cross-cutting/personal-data-export-isolation.test.ts` seeds A and B in every section with a seeder, downloads A's export and searches it for B. A module adds the seeder for its section to its `tests/spec-world.ts` (`personalData: '<section>'`) or says in that test why it has none. A module's own contract file therefore does not assert "never lists someone else's".

#### File map

| Path                                  | Contents                                                          |
| ------------------------------------- | ----------------------------------------------------------------- |
| `src/modules/orders/tests/contract/…` | `/orders` — the role-branch guard, unrestricted and scoped caller |

### From `understand/defences/http-and-caches.md`

#### Caches

| Attack                                      | How it works                                                                     | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web cache deception                         | `/account/me.css` confuses the cache into storing a private page                 | No route whose answer depends on who is asking (`orders`, `users`' directory, `tasks`) is ever Redis-cached at all — RFC 9111 §3.5, `cache.ts#privateNoCache`. A route that IS cached (`products`, `locales`) declares a `scopeKey` that bypasses Redis outright for a caller who sees more than the shared answer — `cache.ts#CacheOptions.scopeKey`, `kernel/access/query.ts#hasAnonymousReadScope` |
| Cache serves the wrong caller (cookie mode) | the session cookie picks the answer, but the cache keys on neither it nor `Vary` | `getAuth` adds `Vary: Cookie` in cookie mode (`authorizations.ts#getAuth`); `Authorization` and `Accept-Language` are named by `setCache`                                                                                                                                                                                                                                                             |

### From `build/load-testing.md`

#### Steps {#running-one}

```bash
npm run compose:restart     # or: npm run dev
npm run bench               # GET /products — cached read path
npm run bench hit /orders   # any other GET path
TOKEN=<access token> npm run bench hit /orders   # a route that needs a session
VUS=50 DURATION=60s npm run bench hit /products/<id>
```

### From `build/documentation-style.md`

#### What the docs-references check sweeps {#what-check-docs-references-sweeps}

| Rule                               | Why                                                                                                |
| ---------------------------------- | -------------------------------------------------------------------------------------------------- |
| Resolution is by suffix            | `orders/model.ts` matches `src/modules/orders/model.ts` without spelling the root path.            |
| Link anchors are checked too       | `[x](../reference/page.md#a)` against VitePress's own slug (`@mdit-vue/shared`), not a copy of it. |
| `@`-prefixed tokens use `tsconfig` | `@modules/orders` is checked; `@asyncapi/cli` matches no alias and is read as an npm package.      |

### From `build/docker-and-podman-reference.md`

#### Scheduler

| Container | Image               | Port(s) | Role                                                                                                                    | Read next                           |
| --------- | ------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `cron`    | `docker/Dockerfile` | none    | Runs `docker/crontab` with supercronic, the production scheduler. One replica, so two `reap:orders` passes cannot race. | [Runtime](../understand/runtime.md) |

### From `understand/api-standards.md`

#### Where we differ, and why

| id | Standard says | We do | Why | Source |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `oauth-callback-get` | RFC 9110 §9.2.1: a GET is safe, it changes nothing | `GET /account/oauth/{provider}/callback` sets a session | the identity provider redirects the browser, and a redirect is a GET; the method is not ours to choose. The `state` cookie is the CSRF guard: [OAuth](account-oauth.md#the-endpoint-surface-and-how-failure-travels) | from memory (RFC 6749 §3.1.2) |
| `line-answers-parent` | RFC 9110 §15.3.2: a 201 names a new resource at `Location`. AIP-133: a Create MUST return the resource itself; AIP-135: a Delete SHOULD return `Empty` | RFC 9110 §9.3.3: a POST that creates a resource SHOULD answer 201 with a `Location` naming it (§15.3.2: a 201 names a new resource there). AIP-133: a Create MUST return the resource itself; AIP-135: a Delete SHOULD return `Empty` | a line write (cart item, saved product, stock alert, webhook secret) answers 200 with the whole parent; an order timeline note, a record with its own `DELETE`, answers 201 | a line has no read of its own, and the parent is what the client re-renders: [A line is written through its parent](../understand/write-methods.md#a-line-is-written-through-its-parent) | RFC: verified 2026-11-10, https://www.rfc-editor.org/rfc/rfc9110.html (§9.3.3); AIP: verified 2026-11-08, https://google.aip.dev/133, https://google.aip.dev/135 |
| `signup-refusal-201` | RFC 9110 §15.3.2: a 201 means created | when antibot rung 2 (`NODE_ANTIBOT_EMAIL_POLICY`) refuses an address, `POST /account/signup` still answers 201 with the account body and `Location: /account`; nothing is stored and no session cookie is set | a bot must not learn its address was refused. Only the missing `Set-Cookie` tells the two apart; rung 2 is off by default: [Deliberate exceptions](../understand/write-methods.md#deliberate-exceptions) | verified: https://www.rfc-editor.org/rfc/rfc9110#section-15.3.2 |
| `hard-delete-path` | AIP-135: Delete at the resource name | `DELETE /x/{id}/hard` is an alias of `?hardDelete=true` | the destructive variant has its own URL so it is asked for on purpose; a client or gateway that drops a query or body can't turn it into a soft delete: [Endpoints](../reference/endpoints.md#users-staff), [Content-Type](../understand/write-methods.md#content-type-415) | verified: https://google.aip.dev/135 |
| `collection-delete` | AIP-135: a Delete names one resource. Deleting many is a custom POST: `:batchDelete` with the names (AIP-235, "POST (not DELETE)"), or `:purge` with a filter and a `force` dry run (AIP-165) | `DELETE` on the collection empties the caller's own rows: `DELETE /cart/items` (200, the empty cart), `DELETE /notifications` (204, `audience` narrows it), `DELETE /account/sessions` (204, every session ends) | RFC 9110 §9.3.5 lets a DELETE target any resource, a collection included, and RFC ranks above AIP. The caller removes all of its own rows, not a named set or a filter over thousands, so neither batch nor purge fits. GitHub's remove-all-labels is the same shape. Shopify (`POST /cart/clear.js`) and Solidus (`PUT …/empty`) use an action instead: [DELETE — remove](../understand/write-methods.md#delete-—-remove) | verified 2026-11-08: https://google.aip.dev/135, https://google.aip.dev/165, https://google.aip.dev/235, GitHub labels API, Shopify ajax cart; Solidus from memory |
| `unversioned-writes` | RFC 9110 §13.1.1: an origin that receives `If-Match` MUST evaluate it before performing the method | a write takes `If-Match` only on a path the contract marks `x-versioned`; every other write ignores the header, and which resources are versioned is argued in the link below | two staff overwriting each other is a real loss on a subscription, a language and an entity's translations, so those are versioned. The rest have one owner or one field (an address in its book, a shipment's tracking code, a backorder limit), no GET on their URL to read a tag from (the cart, the default address, a cover upload), or their own state rule with a 409. A delete on such a path skips it too: a security action (log out, revoke a key) must never be refusable by a stale tag, and a language delete removes its rows first. A delete on a versioned path evaluates `If-Match` when one is sent (optional, RFC 9110 §13.1.1); our frontend sends none, so a delete from its screens is never refused for a stale version. GitHub, Stripe and Shopify check nothing; Google AIP-154 offers the check "where it is important": [Which resources are versioned](../understand/write-methods.md#which-resources-are-versioned) | verified: https://www.rfc-editor.org/rfc/rfc9110#section-13.1.1, https://google.aip.dev/154 |

### From `build/module-removal.md`

#### Re-running the deletability check

```bash
SB=$(mktemp -d)                                   # outside the repo
rsync -a --exclude node_modules --exclude .git ./ "$SB"/
cp -al node_modules "$SB"/node_modules            # same filesystem, or copy it
cd "$SB"

rm -rf src/modules/{products,cart,orders}
npm run regenerate                                # the registry drops them
npx tsc --noEmit                                  # THE assertion: 0 errors in scripts/db/**, and none
                                                  # in src/** from a module that did not DECLARE
                                                  # the dependency in its manifest

#### probes are discovered by directory scan, so there is no list to edit
npm run contracts:bundle
npx spectral lint openapi.yaml --ruleset shared/contracts/spectral.yaml
npm test                                          # everything else: a report, not a verdict
```

Pick domains that are **depended upon**, not leaves — deleting a leaf proves very little. The three
above are the interesting set because `cart → products`, `cart → orders` and `orders → products` are
all declared edges.

### From `build/module-lifecycle.md`

#### What it actually cost

`wishlist`, measured at its addition, with the section-order entries and docs registrations since
made optional or automatic:

### From `understand/strategic-ddd-subdomains.md`

::: warning These values are an example, not a finding
A boilerplate has no core domain. It cannot know what the next project's will be, and what it ships
— products, orders, cart — is the textbook case of a _generic_ subdomain dressed as a core one. The
mechanism is the deliverable; the first thing a real project should do is re-decide every row of
that table.
:::

Unlike `subdomain`, this line is enforced for **imports** only: `tsc` checks them, and
`.dependency-cruiser.cjs`'s `core-cannot-reach-shop` rule, keyed on the `tier:` tags, fails closed on a
`core` module importing a `shop` one, the same way `module-coupling-<name>` fails closed on an
undeclared sibling import. Shop words in a core module are kept out by review and the DDD audit's
tier-words class (D9), not by a tool. `webhooks` is labelled `core`: delivery, retries and signing are
generic, and each module declares its own public events on its manifest (`publicEvents`,
`kernel/registry.ts`'s `resolvePublicEvents`), so `webhooks` subscribes to whatever is registered
instead of importing `orders`/`payments` event constants directly. `notes` is `core` too: a real
feature, and the module to copy ([the module template](../understand/modules.md#the-module-template)). Its one
rule is its draft, published, archived lifecycle. The core tiers carry no `shop` tier; `notes` stays in every tier until you
delete it, so a deployment copies it first and then removes it.

### From `build/dependency-graph.md`

#### Reachability

is a question about the whole graph, and it is the one that survives a refactor. Nobody adds
`import '@modules/orders'` to an infrastructure file — they add a helper that already had it, and
the direct rule stays green while the tier stops being pure. `reachable: true` asks for the path
rather than the edge:

#### Domain purity — an allow-list, not a deny-list

```js
{
    name: 'domain-purity-orders',
    from: { path: '^src/modules/orders/domain/' },
    to: { pathNot: '^src/modules/orders/domain/|^src/types' }
}
```

#### Module coupling

```yaml
#### src/modules/cart/module.yaml
subdomain: core
dependsOn:
    - addresses # the checkout's delivery address
    - delivery # shipping price, pure functions
    - inventory # how much can be sold, read from the ledger
    - orders # placeOrder — the one function every order is written through
    - payments # listPaymentMethods, to validate the requested method
    - products # prices and availability
    - shop # the currency and the countries the shop ships to
    - users # the buyer
```

The fix for a real cycle is always the same: the sibling that has to reach back moves the read onto
the domain event bus (`kernel/events.ts`) instead — see `webhooks`, which reacts to
`orders`' and `payments`' events without importing either.

#### Three settings that decide whether the rules mean anything

`tsPreCompilationDeps` is deliberately **off**, so the graph is the one that exists at runtime.
Turned on it also carries `import type` edges, which TypeScript erases: it reported eight "cycles"
across `cache.ts`, `queue.ts`, `dependency-health.ts` and the payments provider port, every one closed by a
type-only import. None can produce the boot-order failure the rule is for, and none can be fixed
except by deleting a type import that is doing its job. Nothing is lost — a direct
`import mongoose` from the domain layer, type-only or not, is already refused by
`no-restricted-imports`.

### From `build/contract-fragmentation-state.md`

#### Current state

```yaml
x-personal-data:
    orders: # the property name in the export
        required: false # optional, defaults to true
        schema: { type: array, items: { $ref: '#/components/schemas/Order' } }
```

#### Which schemas stayed shared, and why

A schema lives with the module that owns the thing it describes, and other modules `$ref` it by
file (`../orders/openapi.yaml#/components/schemas/Order`). Only what has no single owner stays in
`shared/contracts/openapi.root.yaml`:

The root file is the authority for the exact set. Everything else is owned: `Product` and its tax
fields by `products`, the order schemas by `orders`, `CartItem` by `cart`, the password fields by
`account`, the abilities schemas by `access`.

### From `understand/layers.md`

#### Why persistence stays behind the repository {#persistence-behind-the-repository}

`local/no-persistence-imports` enforces it at the import, because that is where it stops being
true. A collection has exactly one door, `repository.ts`, which owns the query shapes and the
mapping from documents to plain data. A second door is why a field rename in `model.ts` turns into
a hunt through callers, why a lean/hydrated mix-up survives review, and why `orderModel.updateOne`
ends up running from a service with none of the repository's guards around it.

### From `understand/strategic-ddd.md`

The twin makes the opposite call, and correctly: `boilerplate-php-laravel-backend` keeps its
`dependsOn` edges because `ModuleRegistry::inDependencyOrder()` sorts the seeders with them —
an `orders` row has foreign keys to a product and a user, so the graph decides who is written
first. Mongo has no foreign keys. This repo's seeding order is a small `after` graph of its own
(`scenarios/waves.ts`, run from `scenarios/furnished.scenario.ts`; today only `products` waits, for
`locales`), separate from `dependsOn` — which is why the same field is documentation here and
load-bearing there.

### From `build/testing-and-docs.md`

#### Reading a run

```
[test-report] 1754 tests in 124 suites — 1754 passed, 0 failed (100.1s of suite time)

  module           suites  tests  failed     time
  account              13    147       0    20.9s
  orders               12    121       0    18.3s
  (cross-cutting)      20    177       0     4.1s
```

### From `build/test-doubles.md`

#### The door: `NODE_ENV=development`

The file does four things, in order: reads `.env`, gives `NODE_PAYMENT_PROVIDER`,
`NODE_MAIL_TRANSPORT` and `NODE_PSEUDONYM_KEY` a development default **when unset**, registers
the doubles jest also gets (`registerDoubles()`), then the ones only a development process gets
(`registerModuleDevelopmentDoubles()`: the `account` module's `<module>/development.ts` registers the OAuth
`fake`). The file imports no module itself, and jest's `register.ts` never calls the second list.
Loading it twice (`scenario:apply` in development does) is harmless: a registration replaces its
own entry, and a default only fills what is unset.

### From `build/testing-quickstart.md`

#### Running one thing

```bash
npx jest --runInBand -- src/modules/products      # every suite the module owns (31 test files)
npx jest --runInBand -- src/modules/orders/tests/unit
```

#### Reading a failure

```
[test-report] 1754 tests in 124 suites — 1754 passed, 0 failed (100.1s of suite time)

  module           suites  tests  failed     time
  account              13    147       0    20.9s
  orders               12    121       0    18.3s
  products              7     72       0     2.7s
  (cross-cutting)      20    177       0     4.1s

  slowest suites
     10.4s  src/modules/cart/tests/unit/service.test.ts

  failures
  ✖ [orders] orderService.cancel releases the hold
      src/modules/orders/tests/unit/service-crud.test.ts
      Error: expected 2 to be 3
```

`bench checkout` **writes** — it creates orders and moves stock. Point it at a throwaway
database and `npm run scenario:apply:reset` afterwards.

### From `build/contract-request-data.md`

#### The world

- **A path seeds only what it names.** A contribution is named by one of its `parameters` appearing in the path, or by one of its `pathPrefixes` matching it, and brings the rows it `needs` along. `/payments/{id}` seeds a payment, its order and the order's product; `GET /orders` seeds nothing.
- **A body can name more.** A body field `FIELD_OVERRIDES` relinks to a row (`POST /orders` carries a product and a buyer) is listed per operation in `ROWS_THE_BODY_NAMES`, and passed as the third argument.
- **No path, every row.** A sweep that must not prove less than the whole surface calls `seedWorld(owner)`: both fuzz files do, because a fuzzed body draws its ids from the world and a list read should answer something, not an empty page. The sweeps that scope by path are the request-contract walk, the soft-delete restore walk, `malformed-ids` and `method-not-allowed`.
- **The parameter's name beats the URL's prefix.** `{productId}` under `/orders/` is a product, so `buildUrl` asks for an exact `parameters` match before it tries a prefix.
- **Each module ships its own.** `src/modules/<module>/tests/spec-world.ts`, found from disk: the module owns the row it seeds, and a removed module takes its seeder along.
- **A 404 or 409 is covered elsewhere.** An operation that answers 404 or 409 in the sweep (a lookup with no row to find, a state that needs setting up) is covered by its module's 2xx tests; the sweep proves only the schema check for it.

### From `understand/reading-path.md`

#### 4 · `src/modules/notes/module.ts` — one module, declared

**Take away:** compare it with `src/modules/orders/module.ts`, which declares `subscribe` and whose
docblock explains what it reaches for. That is the whole difference between a leaf domain and a
connected one.

### From `understand/defences/data-layer.md`

#### The query

| Attack                   | How it works                                       | This boilerplate                                                                                                                                                                                                                                                                                                                                |
| ------------------------ | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Orphaned / residual data | soft-deleted rows still readable; missing cascades | Soft-deleted rows are filtered by each module's own compiled scope (`orderService.callerScope` and siblings), merged into the read the same way the owner clause above is, not by each caller remembering to. `search()` has no default scope: a caller says whose rows, or says `UNSCOPED` — `infrastructure/persistence/create-repository.ts` |

#### The cache

| Attack                              | How it works                                  | This boilerplate                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cache poisoning (application cache) | the key is missing the user, tenant or locale | No route whose answer depends on identity is cached at all (`orders`, `users`' directory, `tasks` — `privateNoCache`, never Redis); a route that IS cached (`products`, `locales`) keys on the RESOLVED `scopeKey`, the locale and the route's DECLARED `keyParameters` — see [HTTP and caches](../understand/defences/http-and-caches.md#caches) |

### From `understand/start.md`

(Most larger modules split `service.ts` into a `services/` folder, `cart` and `orders` among them — same layer, more files.)

| When you read…                | It means                                         | Example                  |
| ----------------------------- | ------------------------------------------------ | ------------------------ |
| "a domain", "modular domains" | one business area = one folder in `src/modules/` | `cart`, `orders`         |
| "the `domain/` folder"        | the pure-rules layer _inside_ one of those       | `orders/domain/rules.ts` |

### From `build/property-testing.md`

#### What makes a good target

| Target                                | Invariants worth stating                                                                  |
| ------------------------------------- | ----------------------------------------------------------------------------------------- |
| `src/modules/orders/domain/totals.ts` | order-independent, non-negative, zero for empty, additive over concatenation, never `NaN` |

### From `understand/domain-layer.md`

#### 3. DDD vs feature/domain architecture

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 25, 'rankSpacing': 35}}}%%
flowchart LR
    subgraph BY_LAYER["❌ package by layer"]
        direction TB
        L1["controllers/<br/>products · orders · cart"]
        L2["services/<br/>products · orders · cart"]
        L3["models/<br/>products · orders · cart"]
    end

    subgraph BY_FEATURE["✅ package by feature"]
        direction TB
        F1["products/<br/>controller · service · model"]
        F2["orders/<br/>controller · service · model"]
        F3["cart/<br/>controller · service · model"]
    end

    classDef bad fill:#fee2e2,stroke:#dc2626,color:#111827;
    classDef good fill:#dcfce7,stroke:#16a34a,color:#111827;
    class L1,L2,L3 bad;
    class F1,F2,F3 good;
```

#### 5. Should you go further?

The expensive option is an aggregate root, a repository returning domain objects instead of
`OrderDocument`, and invariants enforced at construction rather than by a Mongoose schema
validator — worth the redesign only once a real core domain argues, by hand, about rules the
`domain/` folder's plain functions can no longer keep straight.

### From `understand/security-m2m.md`

#### Machine-to-machine credentials

| Guard                | Admits                              | For                                                                                                                                                                                                                                 |
| -------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isAuthOrCredential` | a session OR an `sk_...` credential | routes whose subject is the TENANT'S DATA — `users`, `inventory`, `audit-logs`, `webhooks`, `tasks` below its public routes, `orders`' purchase holds (`purchase-hold-routes.ts`), and the write halves of `products` and `locales` |

### From `build/mutation-testing-ratchet.md`

So the order is by **blast radius**, not by percentage. the account login service (`src/modules/account/services/login.ts` since the split) at 53% mattered more
than a lower-scoring model of an order line, because every application has logins and only this one
has orders.

### From `build/ai-auditing.md`

All of them take one argument — a module (`orders`), a path, or `--diff` for whatever the working
tree touched. The two compliance prompts, `ddd-drift` and the two `api-*` audits default an empty argument to the
**whole repo** (for `api-*`, the whole contract) rather than the touched modules — a compliance gap, a DDD drift or
a difference from an API standard is rarely introduced by the change that happens to surface it.

#### Naming the scope

| Argument | `<SCOPE>`                  |
| -------- | -------------------------- |
| a module | the module name — `orders` |

### From `build/mutation-testing-oom.md`

#### Finding the culprit

```bash
npx stryker run --mutate 'src/modules/orders/repository.ts' --concurrency 1
```

#### What it turned out to be — and how the control proved it

Measured 2026-08-14. The decisive experiment was a **control with one variable changed**: mutate
`src/infrastructure/http/response.ts` (206 lines, whose covering tests open no database) instead of
`src/modules/orders/repository.ts` (204 lines, whose tests do). Near-identical size, opposite
database dependency.

### From `build/ai-auditing-code-shape.md`

#### How to run one

- **Claude Code** — `/audit-spec-drift orders`, `/audit-code-shape --diff`, and so on. The pointer
  passes the argument through as the scope.
- **Any other AI tool** — _"Read `scripts/audit/spec-drift/SKILL.md` and follow it, scope
  `orders`."_ It needs to be able to read the repo; an audit that cannot open `openapi.yaml` has
  nothing to compare against.

### From `understand/defences/authentication.md`

#### Step-up authentication

Mounted per-route in `account/routes.ts`, `cart/routes.ts`, `delivery/routes.ts`, `orders/routes.ts`, `payments/routes.ts`, `returns/routes.ts` and `users/routes.ts`; enumerated by
`tests/cross-cutting/step-up-auth-routes.test.ts` so a new sensitive route cannot quietly skip it.

## Read next

- [Creating an order, exports and mails](./orders-creation-and-exports.md) — a deeper page of this module
- [Order status and timeline](./orders-status-and-timeline.md) — a deeper page of this module
- [Withdrawal window, purchase hold and shop identity](./orders-withdrawal-and-hold.md) — a deeper page of this module
- [Modules overview](./start.md) — the whole context map
- [`inventory`](./inventory.md) — where the units actually move
- [`payments`](./payments.md) — the money half of the same transition
- [Tactical DDD](../understand/tactical-ddd.md) — why this is the aggregate candidate
- [Events & Logging](../understand/events-and-logging.md) — `order.canceled` and `inventory.reservation_expired`
