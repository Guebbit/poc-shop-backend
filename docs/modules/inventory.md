---
type: concept
audience: [developer]
---

# inventory

The only writer of stock in the application.

::: tip At a glance
**Owns** — the stock counters (its own `stocklevels` collection), the reservation lifecycle,
and the ledger that explains both.
**Depends on** — [`products`](./products.md), whose settings (sale flags, backorder switch, dates)
decide the availability this module tells shoppers. The level is the only place stock lives.
**Breaks if you change** — any transition's conditional claim. It is what makes each one exactly-once.
:::

## Its neighbourhood

<!-- module-graph:inventory:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    inventory["inventory<br/><i>this module</i>"]
    cart["cart"]
    delivery["delivery"]
    orders["orders"]
    products["products"]
    returns["returns"]
    shop["shop"]
    shop_tasks["shop-tasks"]
    stock_alerts["stock-alerts"]

    cart --> inventory
    delivery --> inventory
    orders --> inventory
    returns --> inventory
    shop_tasks --> inventory
    stock_alerts --> inventory
    inventory --> products
    inventory --> shop
    products -. "product.created" .-> inventory
    products -. "product.deleted" .-> inventory
    products -. "product.terms_changed" .-> inventory
    inventory -. "inventory.backorder_allocated" .-> delivery
    inventory -. "inventory.reservation_expired" .-> orders
    inventory -. "inventory.hold_orphaned" .-> shop_tasks

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class cart,orders,products core;
    class delivery,returns,shop,shop_tasks,stock_alerts supporting;
    class inventory centre;
```

<!-- module-graph:inventory:end -->

## Who can do what

Every rule this module declares and who holds it, role by role. The rule is what a route guard asks for; the set is what a role lists.

<!-- permissions:start -->

| Rule                   | Set                   | `guest` | `unverified` | `customer` | `manager` | `warehouse` | `support` | `editor` | `moderator` | `admin` | `operator` | Credential | What it lets them do                                                                                       |
| ---------------------- | --------------------- | ------- | ------------ | ---------- | --------- | ----------- | --------- | -------- | ----------- | ------- | ---------- | ---------- | ---------------------------------------------------------------------------------------------------------- |
| `read:StockLevel`      | `InventoryDisplay`    | —       | —            | —          | ✅        | ✅          | —         | —        | —           | ✅      | —          | ✅         | Read stock levels and the movements behind them.                                                           |
| `create:StockMovement` | `InventoryManagement` | —       | —            | —          | —         | ✅          | —         | —        | —           | ✅      | —          | ✅         | Record a receipt or an adjustment. Stock never moves without one.                                          |
| `update:StockLevel`    | `InventoryManagement` | —       | —            | —          | —         | ✅          | —         | —        | —           | ✅      | —          | ✅         | Edit a product's stock level, i.e. set its preorder limit. The counters move only through stock movements. |
| `sweep:StockLevel`     | `InventorySweep`      | —       | —            | —          | —         | —           | —         | —        | —           | ✅      | —          | ✅         | Clear expired reservation holds. The expiry tick, not a role's own tool.                                   |

✅ held · `own` only the caller’s own rows · ⚡c / ⚡s needs a freshly proved session (critical / sensitive) ·
Credential: ✅ when an API key can be minted with the rule (a tier without an api-keys module mints none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.yaml`, asked of the
evaluator — [Authorization](../understand/authorization.md) explains the model.

<!-- permissions:end -->

## The story

The counters live in this module's own `stocklevels` collection — one row per product, written
only by `applyTransition`, beside the ledger row that explains every move. `products` holds no
stock at all: a shopper reads availability from this module ([below](#the-availability-reads)).
**Every change to a stock count is a transition here.**

A new product's stock level arrives as `product.created` through the outbox, which delivers at
least once. `openLevel` inserts the row at zero and books nothing, so a redelivery finds it and
changes nothing. A product has no stock until a receipt gives it some: `POST /inventory/levels/{productId}/receive` is
the only transition that creates units, so every unit has a ledger row and a caller holding
`create:StockMovement`.

Every transition, who calls it, which counters it moves and which ledger `reason` it writes is one
table, in [Reservations](./inventory-reservations.md#counters-and-ledger-reasons). The stocktake `adjust` and
`restockReturnedLines` (goods a customer sent back are received: the returned lines go back on `onHand`,
one `restock` movement each) are this module's.

::: warning Exactly-once, by construction
Each transition claims the reservation's status **conditionally**, so a cancel racing the sweep — or
a provider webhook delivered twice — resolves to exactly one winner. That conditional claim is the
correctness of this module; there is no lock anywhere else holding it up.
:::

A paid order always commits its hold. `commitForOrder` or `shipForOrder` finding no hold to claim is
either a benign replay (already `committed` or `shipped`) or an incident — see
[Reservations](./inventory-reservations.md#orphaned-hold) for
which is which, and what gets recorded.

The ledger is not a reaction to a counter change, it is half of one. `stockmovements` rows are
written by the same call that moves the counter, which is why there is no `product.stock_moved`
event: with one, every mover would have to remember to announce on every path, rollback paths
included. A counter change nobody recorded is a corrupt audit trail, not a smaller feature.

Reads go through `availableFor`: one batched ledger read that [`cart`](./cart.md) uses for its
stock flags and its checkout, so a line never reads as fitting and then fails at the hold. For a
product that is a preorder the caller says so, and the read answers with what is left of its
allowance instead of the shelf.

Deleting this module leaves a shop that cannot sell. That is the honest consequence of owning
something.

## Why `products` holds no stock {#why-products-holds-no-stock}

The product record carries no stock counts, and no copy of them. Three shapes were weighed for how
a shopper still learns whether a product can be bought:

1. **A separate availability read, answered here.** Chosen
   ([below](#the-availability-reads)): the product answer carries details, which change on an edit,
   and the stock signal is its own read with its own short cache, so a busy product stops having
   its details re-read on every sale.
2. **`products` imports this module and reads live.** Rejected: a live cross-collection read at
   catalogue-read time is a join in every way that matters, just not spelled `$lookup`.
3. **`products` keeps a maintained projection of the counters.** Tried first, then removed: every
   stock write had to push the copy, a failed push left it lying until the next move, and the copy
   needed a version to stop a late snapshot overwriting a newer one.

A caller that moves several products at once (a multi-line checkout, a hold's release) clears them
in one batch. A payment that serves a preorder moves counters inside the payer's transaction, where
a cache delete cannot roll back, so it announces `inventory.backorder_allocated` (and a payment on a
released hold that takes its units again, `inventory.stock_retaken`, see
[why](./inventory-reservations.md#money-can-land-on-a-released-hold-take-the-units-again)) and this
module deletes the entry once the commit has landed. A plain payment moves no counter, so it
announces nothing.

Write order matters and is deliberate: the counter and its ledger row commit first, as
`applyTransition` does it — the transition IS the source of truth the moment it commits. The
delete that follows never rejects and is never a reason to fail a transition that already
committed; the entry's own 60 seconds bounds one that did not land.

The same call deletes each product's `availability:<id>` entry, the one cache a stock move makes
stale: every stock write (receipt, adjustment, hold, release, both sweeps, a return's restock) ends
in `forgetAvailability`, so one call covers routes, jobs and webhooks alike. It clears nothing in the
`products` response cache, because the product answer carries no stock. `GET /products/:id` is
`browserRevalidate`, so a browser checks first instead of keeping the page for an hour — see
[Redis cache](../understand/redis-cache.md).

One consequence worth naming: this module imports `products` (for a shortfall's title, and for the
terms the availability read judges). Only `products → inventory` would be a cycle, and nothing
creates it.

## The availability reads {#the-availability-reads}

What a shopper is told about a product's stock, in Google Merchant's words: `availability`
(`in_stock`, `out_of_stock`, `preorder`, `backorder`), with the last two `availabilityDate`, and
`quantityAvailable`, how many can be bought now (Shopify's `ProductVariant.quantityAvailable`).
This module answers it under the catalogue's URL, through its own router mounted at `/products`
(the pattern of `payments` serving `/orders/{id}/payments`):

| Request                                | Answer                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------ |
| `GET /products/{id}/availability`      | one product; an unknown or hidden one is a `404`, as for `/{id}`               |
| `GET /products/availability?id=a&id=b` | many, at most 100 ids (a 101st is a `422`); unknown or hidden ids are left out |

The rule that turns settings and counts into a value is `availabilityOf` in the `products` domain
(`out_of_stock` covers every "cannot be ordered": sold out, not on sale, a preorder whose allowance
is full). `availabilityDate` is the release day of a preorder, or the restock day of a backorder,
or `BACKORDER_PROMISE_DAYS` from today when it names none.

`quantityAvailable` is the shelf, plus the room left under the backorder cap while the product is
open to backorder; only the room for a preorder. It is `0` exactly when the answer is `out_of_stock`
(not on sale included), and **absent when there is no limit** (an uncapped backorder; `Infinity` is
never served). The raw `onHand` and `reserved` stay behind `read:StockLevel`. The rule, with the
judging order, is `availabilityOf` and `shared/cases/availability.cases.yaml`. The cart reads the same
judgement uncached (`liveAvailabilityOf`), so a clamp never works from a number a stock move has changed.

```mermaid
flowchart LR
    R["GET availability"] --> M{"MGET<br/>availability:&lt;id&gt;"}
    M -->|hit| F["filter per caller<br/><i>read:Product</i>"]
    M -->|miss| B["level + product<br/>availabilityOf"] --> S["store 60 s"] --> F
    F --> A["answer"]
    W1["every stock move<br/><i>forgetAvailability</i>"] -.->|delete| M
    W2["product.terms_changed<br/>product.deleted"] -.->|delete| M
```

**One Redis entry per product, `availability:<id>`, 60 seconds, no tags.** A batch reads every entry
at once, computes only the missing ones and stores each under its own key, so id order and
duplicates do not matter and the language is not part of the key. This module owns the whole cache:

- **Stock moves** delete the key in the funnel every stock write ends in, for every id it is given.
- **Edits to the product** reach it through `product.terms_changed` (a change to `purchasable`,
  `allowBackorder`, `active`, `releaseDate` or `restockDate`, and a restore) and `product.deleted`,
  both outbox events, so the delete lands when the relay delivers them, not at commit.
- **The 60 seconds** covers what nothing announces: a release or restock date passing, and the
  shop's calendar day turning over. A read in flight can still store an old answer after a delete,
  for at most those 60 seconds.

The entry holds the product's `active` and `deletedAt`, because the cache has no caller in its key:
after the read, each caller is judged with `read:Product`, so a guest never gets a hidden product
from a hit and staff (`display:Product`) do. The browser always re-checks: `public, no-cache` and an
ETag, so an unchanged answer is a `304`.

Mount order matters here and nowhere else in the app. `products` mounts `/:id`, which would read
the word `availability` as an id and answer `404`, so `inventory` must be mounted first. The
registry lists modules alphabetically, which gives that order, and
`tests/integration/availability-route-order.test.ts` fails if it ever flips.

## The pipeline

Checkout, an admin with a clipboard, and a received return move stock. Every one of them writes
the ledger in the same call that moves the counter.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 55}}}%%
flowchart LR
    CO["checkout · admin order create"] -->|reserveForOrder| H["held<br/><i>reserved+</i>"]
    H -->|"commitForOrder<br/><i>payment confirmed</i>"| P["paid<br/><i>no counter moves</i>"]
    P -->|"shipForOrder<br/><i>the parcel leaves</i>"| S["shipped<br/><i>onHand− reserved−</i>"]
    P -->|"releaseCommittedForOrder<br/><i>canceled before dispatch</i>"| B
    H -->|"releaseForOrder<br/><i>order canceled</i>"| B["back on the shelf<br/><i>reserved−</i>"]
    H -. "the sweep · hold timed out" .-> B
    B -. "inventory.reservation_expired" .-> OR["orders<br/><i>cancels the order</i>"]
    RC["admin receipt<br/><i>supplier delivery</i>"] -->|onHand+| L
    AD["admin adjustment<br/><i>stocktake</i>"] -->|"onHand ±"| L["stockmovements<br/><i>the ledger, written by the same call</i>"]
    S --> L
    P --> L
    B --> L

    classDef hold fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef done fill:#ccfbf1,stroke:#0f766e,color:#111827;
    classDef entry fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef ledger fill:#ede9fe,stroke:#7c3aed,color:#111827;
    class H,P hold;
    class S,B done;
    class CO,RC,AD,OR entry;
    class L ledger;
```

## Reading the stock board

The admin low-stock gauge and the stock board both read `stocklevels` directly — paged, sorted
`{available: 1, _id: 1}` so the lowest-stock products come first with a stable tie-break — then
call `productService.findManyByIds`/`countPublic` for the titles and visibility to show alongside
each row. That is API composition, not a join: this module never asks `products` for a `$lookup`,
and `products` never asks this module to look inside `stocklevels`. Each side stays the only door
onto its own collection, at the cost of two calls instead of one aggregation.

The same two numbers the gauges export reach the observability overview as `inventory.lowStock` and
`inventory.unitsReserved`: this module declares them in its manifest, and the overview imports
nothing of it. See [What other modules add to the overview](./observability.md#overview-figures).

## Alert rules {#alert-rules}

This module's own rules are in its `alerts.yaml`, with their `promtool` cases in `alerts.test.yaml`; `npm run regenerate` joins them into the app rules ([Prometheus](../operate/prometheus.md#alert-rules)). Every threshold is a starting point: tune it to your traffic before trusting it. <!-- doc-paths:ignore -->

| Alert                      | What it means                                                                                                                                                               |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ReservationExpiryFailing` | `inventory_overdue_holds` (holds still open > 10 min past their deadline) stays above zero for 15 min; the sweep itself still succeeds, so `FrequentSweepStale` stays quiet |
| `PaidOrderWithoutHold`     | a paid or shipping order has no stock hold to settle: [runbook](../modules/inventory-reservations.md#orphaned-hold)                                                         |

## Moved here from the shared pages

What the shop said in the shared pages that is about this module. Each part names its source page, which now carries the text every tier shares.

### From `build/demo-profile.md`

```mermaid
flowchart LR
    Spec["spec: cy.travel(ms)"] -->|"POST /__test/clock"| Clock["demo clock: Date + ms"]
    Spec -->|"then trigger the job"| Job["e.g. POST /inventory/reservations/sweep"]
    Clock -. "every new Date() reads it" .-> Job
    Restore["POST /__test/restore"] -->|"reset"| Clock
```

#### How a scenario is built

A scenario has two halves. The rows a shop starts with are SEEDED — the catalogue, the languages,
the accounts, the address book. Everything a shop ACCUMULATES is produced by using it: the flow
runner signs each account in and drives the real endpoints, so every order carries the payment,
stock movements, reservation, shipment and audit entries the application itself wrote.

### From `understand/idempotency.md`

The repo already has plenty of DOMAIN idempotency — a reservation keyed on a reservation id, a
provider callback keyed on its own reference — but none of it helps a client retrying a request
the server has never seen before, because the client's own "this is the same attempt" fact is
one only the client holds. `Idempotency-Key` is how it hands that fact to the server.

`src/infrastructure/http/middlewares/idempotency.ts` is the middleware; the schema lives beside
it in `idempotency-model.ts`. Mounted per route — never globally, the same way
`src/infrastructure/http/middlewares/cache.ts`'s `setCache` is — and a no-op when the caller
sends no header at all: on most routes the feature is a courtesy the client opts into. Where a
repeat would move money or stock twice (a [do-not-retry operation](#do-not-retry-operations)) the
key is required, and no header is a 400.

#### Do-not-retry operations

A do-not-retry operation is a write that creates a new real thing every time it runs: a refund
returns money, a stock receipt or adjustment moves the counter, a ship cuts a parcel and takes the
stock. No state machine refuses its repeat, so if a retry runs one a second time, money or stock no
longer adds up. Four operations carry the mark, and the mark is the route's own:

| Operation       | Route                                              | Told to (the route's permission set)           |
| --------------- | -------------------------------------------------- | ---------------------------------------------- |
| `refund`        | `POST /payments/{id}/refunds`                      | `PaymentRefunding` (`create:Refund`)           |
| `receive-stock` | `POST /inventory/levels/{productId}/receive`       | `InventoryManagement` (`create:StockMovement`) |
| `adjust-stock`  | `POST /inventory/levels/{productId}/adjust`        | `InventoryManagement`                          |
| `ship`          | `POST /delivery/fulfillment-orders/{id}/shipments` | `DeliveryManagement` (`update:Shipment`)       |

### From `understand/write-methods-post.md`

Being back in stock does not make `active` an action: availability is derived from the product's
terms and its stock, whichever of five fields or a stock receipt changed it. The same test is written from the domain
side in [the orders page](orders-status-and-timeline.md#action-endpoints-execute-update-does-not-decide).

#### Retrying a POST

A POST is not idempotent: sent twice, it may create twice. Every POST or PATCH whose repeat would
write again accepts an optional `Idempotency-Key`. Send a random one: [Which id to send](../understand/idempotency.md#which-id). Where a repeat would move money or stock twice (the do-not-retry class) the key is
required (400 without it), and a key whose first attempt never reported an outcome answers a stored
409 `IDEMPOTENCY_OUTCOME_UNKNOWN` instead of running again. See
[Do-not-retry operations](../understand/idempotency.md#do-not-retry-operations). A deliberate second click is a new intent with a new key, and acts
again. A PATCH whose merge patch sets absolute values is idempotent by construction and needs
none. Everything else is named, by class, in
[Named exceptions](../understand/idempotency.md#named-exceptions).

### From `understand/write-methods.md`

A stored `null` that means something (a product's `backorderLimit`: no cap) is mapped in the
presenter, so the wire still says "absent". RFC 7396 §1 is why: a `GET` that served `"x": null`,
written back by a `PATCH`, would delete `x`.

### From `understand/domain-layer-folder.md`

**`inventory/domain/transitions.ts` is the other kind of case: the folder holding the model
itself.** It is one table (`counterDeltaFor`) mapping each stock movement reason to the
three counter deltas (`onHand`, `reserved`, `backordered`) it implies, plus the subtraction that defines availability. Nothing about it
needs a database, and everything that does — the conditional writes, the ledger row, the
reservation lifecycle — reads the table rather than restating it;
`src/modules/inventory/tests/unit/transitions.test.ts` pins the actual signed delta each reason
produces against `openapi.yaml`'s own documented table, so a reason added to the contract and not
to this one is a compile error the moment something calls it.

### From `understand/redis-cache-keys.md`

#### Keys this middleware does not own

`availability:<id>` is a plain value in the same Redis, with no tag and a 60 second life, written
and deleted by `inventory` through `getCacheValues`, `setCacheValue` and `deleteCacheValues` in the
adapter, not by `setCache`. It is not cleared by `invalidateCache(['products'])`: a stock move or a
`product.terms_changed` clears it ([why](inventory.md#the-availability-reads)).

### From `understand/modules-template.md`

1. **Effects live in the service.** A controller reads input and calls one service method; a
   repository issues one query. Neither may decide to send an email, emit an event or record audit
   (bar the few handlers that argue an exception in place, listed in [Request Flow](../understand/request-flow.md)) — a rule enforced at both ends would drift the moment one side changed alone, and a controller
   or repository is exactly the layer a future edit reaches for first because it is where the
   request or the query already is. The service is the one place that has BOTH the business
   decision and the authority to act on it, so it is the only place a side effect is written down
   once.
2. **Every multi-document write sequence names how it survives failure.** A write that touches two
   collections (or a collection and a queue) can be interrupted between them by nothing more exotic
   than a process restart — and "it usually finishes" is not a survival strategy, it is an untested
   one. Name which of the three this sequence uses: one atomic write (a single `updateOne`, or a
   Mongo transaction across the two), OR a durable marker plus a **scheduled** sweep that finishes
   what the request started (`inventory`'s reservation-expiry sweep is this shape). A retry loop
   inside the request is not a fourth option — it still leaves the marker-less gap if the process
   dies mid-loop.
3. **A version guard moves on every write.** `updateOne({ _id, version }, { $set: ..., $inc: {
version: 1 } })`, never a plain `findByIdAndUpdate` — a version that does not move on every write
   is a version field that only decorates the document, since two concurrent writers reading the
   same version and racing to save would otherwise both "succeed", the second silently discarding
   the first's write with no error either side can see. Moving it inside the SAME filtered write
   (not a separate check-then-write) is what makes the race impossible rather than merely unlikely.
4. **One presenter per module.** Without it, a controller reaching for its own
   `document.toJSON() as SomeResponse` cast, ad hoc, once per call site, would still have the
   compiler enforce the OUTPUT type — but nothing would enforce that two call sites for the same
   resource agree on how they got there, and a sibling wanting the same shape would find it cheaper
   to copy the cast than to ask. `presenter.ts` is the fix: one pure function per resource
   (`presentProduct(document): Product`), the single place a Mongoose document becomes the wire
   shape, replacing every ad hoc cast in that module's own controllers. The cast is a narrowing,
   not a claim: `toJSON` (`persistence/serialize.ts`) turns every date and ObjectId into text after
   the model's own step, so a presenter's output already holds the text the API type says. The
   lean/list path keeps its date objects. A sibling reaches the
   transform through the owning module's SERVICE, the same door it already uses for a repository
   read — never the presenter file directly, never the wire-shape cast, and never the repository,
   which the [barrel rule](../understand/strategic-ddd.md#_5-published-language-—-the-barrel) already refuses.
   A type import from a sibling's barrel (`export type * from './model'`) is not a leak: it is
   compile-time only, carries no runtime value and writes nothing. What a sibling may not do with
   that type is write through it — no `.save()`, no mutation of another module's document; the
   service is the door for a write. That half is held by this rule, not by the compiler. Only the
   presenter's OUTPUT TYPE may leave the barrel, as
   `export type *`, the same treatment `model.ts` already gets — `barrel-allowed-sources` checks
   both. A module presenting more than one resource shape (webhooks: subscriptions AND deliveries;
   locales: a language AND its entries) uses `presenters.ts`, plural, one function per resource
   inside it; a module whose only shaping is a handful of identical call sites still gets the file
   — the point is one canonical transform, not a line-count minimum.

### From `understand/modules-graph.md`

`inventory` is worth reading as a shape rather than a node. It sits one level above `products`, and
`cart`, `orders`, `delivery`, `returns` and `shop-tasks` depend on it, because it owns the only
writes to the three stock counters (`onHand`, `reserved`, `backordered`): `cart` reads what can be
sold, `orders` holds, commits (inside `markPaid`), ships and releases units, `returns` puts received
goods back, and `delivery` and `shop-tasks` listen to its events.

| Event                           | Emitted by  | Handled by                   |
| ------------------------------- | ----------- | ---------------------------- |
| `inventory.reservation_expired` | `inventory` | `orders` (cancels the order) |

Note who emits: every one comes from a module low in the import graph telling a module above it
something, because a module cannot import its own dependants. `inventory.reservation_expired` is the
clearest case — the sweep releases the units itself and needs nobody's help for that, but cancelling
the order behind the hold belongs to `orders`, which already imports `inventory`. An import back
would be the cycle dependency-cruiser's `no-circular` refuses, so it is announced instead.

There is deliberately **no** stock event. A ledger row written as a REACTION to a counter change
would depend on every mover announcing it on every path, rollbacks included, and a counter change
nobody recorded is a corrupt audit trail. The row is written by the same function call that moves
the counter, so it cannot be forgotten.

### From `build/openapi-workflow.md`

- JSON:API sort tokens (`-createdAt`).
- i18n message keys (`notifications.staff.webhook-disabled`).
- Event names (`order.created`, and `*` for every event): [Internal event names](../build/asyncapi-workflow.md#internal-event-names).
- A value another standard defines (`no-store` from RFC 9111, `about:blank` from RFC 9457, and `MERCHANDISE_NOT_ENOUGH_STOCK` / `MERCHANDISE_OUT_OF_STOCK`, Shopify's `CartWarning` codes).

#### Who may call an operation

| `security`                                 | Meaning                                                                                                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `[{}, {bearerAuth: []}]`                   | a session is optional; one changes the answer (an admin sees inactive rows)                                                                                              |
| `[{}, {bearerAuth: []}, {apiKeyAuth: []}]` | as above, and an API key may also be the credential: the three product reads, where a key holding the wider keys sees drafts and stock                                   |
| `[{cookieAuth: []}]`                       | the `__Host-session` cookie (the refresh token in `jwt` mode, the session id in `cookie` mode) is required: the two SSE streams, since `EventSource` cannot set a header |
| `[{metricsBearer: []}]`                    | the static scrape credential, for `GET /observability/metrics`                                                                                                           |

### From `understand/defences/automation-and-abuse.md`

#### Accounts and content at scale

| Attack                        | How it works                                   | This boilerplate                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spam via forms                | contact or invite features relay attacker text | A honeypot field (`website`) the contract declares and nothing persists: a non-empty value writes the row as `spam` and skips the notification — and the bot still gets its 202, so it learns nothing. The frontend builds the field itself, `aria-hidden` and `tabindex="-1"`, invisible to a sighted visitor — `tasks/services/contact.ts#create` |
| Scalping / inventory hoarding | stock reserved and never bought                | See [Abuse of a legitimate feature](../understand/defences/business-logic.md#abuse-of-a-legitimate-feature) — reservations expire.                                                                                                                                                                                                                  |

### From `understand/strategic-ddd-barrel.md`

#### 5. Published language — the barrel

- **A repository.** `productRepository` leaving the barrel is a handle on a collection: whoever
  holds it can create, update and delete rows of a module it does not own, with that module's
  service — and every rule, event, counter and audit line the service carries — bypassed. A sibling
  read moves to a service function instead. `modules/inventory/index.ts` states the case by
  refusing outright:

### From `understand/api-standards.md`

#### What a cached answer may carry

An answer kept without asking the server (`x-cache: max-age`, or an FE store with `staleTime > 0`)
carries only fields that change when the record's `editRevision` moves, or by a staff configuration
write that clears that entry itself (a language publish). A system write (stock, jobs, the clock,
another module) never counts, even if it clears the entry. Such fields get their own read. An answer
re-checked every time (`revalidate`, `private-no-cache`, `no-store`, FE `staleTime` 0 or a forced
read) may carry derived fields.

## Read next

- [Reservations](./inventory-reservations.md) — the lifecycle and the sweep, in detail
- [`orders`](./orders.md) — what a reservation is attached to
- [`products`](./products.md) — where the counters physically live
- [Domain Layer](../understand/domain-layer.md) — the pure rules behind the transitions
- [Prometheus](../operate/prometheus.md) — the counters this module exports about itself
