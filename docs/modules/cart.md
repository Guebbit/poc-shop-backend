---
type: concept
audience: [developer]
---

# cart

One document per user, and checkout, the transaction the whole shop turns on.

::: tip At a glance
**Owns** — one cart document per user, priced against the live catalogue, and the checkout that ends it.
**Depends on** — more modules than any other. Checkout is where every rule in the shop has to agree at once.
**Breaks if you change** — `clearLinesIfUnchanged`. It is what stops two parallel checkouts becoming two orders.
:::

## Its neighbourhood

<!-- module-graph:cart:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    cart["cart<br/><i>this module</i>"]
    addresses["addresses"]
    delivery["delivery"]
    inventory["inventory"]
    orders["orders"]
    payments["payments"]
    products["products"]
    shop["shop"]
    shop_tasks["shop-tasks"]
    users["users"]
    wishlist["wishlist"]

    shop_tasks --> cart
    wishlist --> cart
    cart --> addresses
    cart --> delivery
    cart --> inventory
    cart --> orders
    cart --> payments
    cart --> products
    cart --> shop
    cart --> users
    products -. "product.deleted" .-> cart
    cart -. "cart.lines_removed" .-> shop_tasks
    cart -. "cart.merge_refused" .-> shop_tasks

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class orders,products core;
    class addresses,delivery,inventory,payments,shop,shop_tasks,wishlist supporting;
    class users generic;
    class cart centre;
```

<!-- module-graph:cart:end -->

## Who can do what

Every rule this module declares and who holds it, role by role. The rule is what a route guard asks for; the set is what a role lists.

<!-- permissions:start -->

| Rule            | Set            | `guest` | `unverified` | `customer` | `manager` | `warehouse` | `support` | `editor` | `moderator` | `admin` | `operator` | Credential | What it lets them do                                                    |
| --------------- | -------------- | ------- | ------------ | ---------- | --------- | ----------- | --------- | -------- | ----------- | ------- | ---------- | ---------- | ----------------------------------------------------------------------- |
| `checkout:Cart` | `CartCheckout` | —       | —            | ✅         | ✅        | ✅          | ✅        | ✅       | ✅          | ✅      | —          | ✅         | Spend the caller's own basket — place an order and start paying for it. |

✅ held · `own` only the caller’s own rows · ⚡c / ⚡s needs a freshly proved session (critical / sensitive) ·
Credential: ✅ when an API key can be minted with the rule (a tier without an api-keys module mints none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.yaml`, asked of the
evaluator — [Authorization](../understand/authorization.md) explains the model.

<!-- permissions:end -->

## The story

Checkout is the one place price, stock, address, shipping and order creation must all agree at
the same instant, and that is why this module carries more edges than any other. **The arrows
are not a smell to be refactored away — they are what a checkout is.** This module is a customer of
those contexts rather than an orchestration layer sitting above them.

A cart is its own collection keyed by `userId`, not a subdocument of the user. Two things follow,
and both are the point: a user response cannot leak a cart it does not carry, and touching a cart
reads and writes one small document instead of the whole account.

::: warning The concurrency rule
`unique: true` on `userId` makes "one cart per user" a database fact rather than something every
write path has to remember — which is what lets every mutation be a single upsert. Checkout then
empties the cart _conditionally on the version it read the lines at_. Remove that condition and two
parallel checkouts turn one cart into two orders.
:::

The second index, `items.productId: 1`, exists for exactly one query: a deleted product has to find
every cart holding it. Without the index that read scans the collection. A third, TTL index on
`updatedAt` (`NODE_CART_RETENTION_DAYS`) drops an abandoned cart; any touch restarts its clock.
Changing the window needs `npm run db:sync`.

Field names match the contract's `CartItem` — `{ productId, quantity }` — so a stored line and a
wire line are the same shape, and there is no mapper between them to keep in sync.

**A line holds at most `NODE_CART_LINE_MAX_QUANTITY` units** (default 10, the contract's hard ceiling is 999):
a `PUT` past it and an add that would push a line past it answer 422
`CART_QUANTITY_LIMIT`, a reorder clamps to what room is left instead and reports it per line (`capped`), and checkout re-checks every line, so a basket
filled before the ceiling was lowered is refused with the lines named rather than quietly trimmed.
It is one of three caps on denial of inventory, with `NODE_MAX_OPEN_UNPAID_ORDERS_PER_ACCOUNT` and
`NODE_RESERVATION_TTL_MINUTES` — see [checkout](./cart-checkout.md).

**A cart holds at most `NODE_CART_MAX_LINES` lines** (default 100, at most 500). `GET /cart` is never
paginated, so the number of lines is bounded where one is written: 100 is the guest cart's own cap
(`MAX_GUEST_LINES` in the frontend), so a guest cart always merges, and Stripe Checkout's; 500 is
Shopify's ceiling. A NEW product in a full cart answers `409 CART_LINE_LIMIT_REACHED`; raising a line
already there is never refused. The cap is a condition in the push's filter (`items.99` must not
exist), which mongod evaluates while holding the document, so a burst of adds cannot all see room. A
filter that misses on an existing cart collides with the unique `userId` index; one more read tells a
full cart from a lost race, which the write's own retry converges. A merge or reorder does not fail on
it: the line is reported `cart_full` (see [merging](#merging-a-guest-cart)), and a reorder where
no line fits answers the same 409. Lowering the cap leaves
a bigger cart as it is: only a new line is refused.

Mongo and not Redis, deliberately: Redis here is cache-only, with no persistence and `allkeys-lru`
eviction. A cart in Redis would make concurrent writes race-free for nothing, paid for in
durability — and would turn one indexed query into a hand-maintained secondary index.

## Why a line has no id

One product is one line, so the product id names the line (`/cart/items/{productId}`,
`updateCartItemByProductId`, `deleteCartItemByProductId`). With variants or options two lines could
hold the same product, so each line would get its own id: the address becomes
`/cart/items/{itemId}` and the operations become `updateCartItemById` / `deleteCartItemById`. What
that costs then: the model, the contract, the frontend cart store, the guest merge, reorder and the
wishlist's "move to cart".

## Stock checked in three places

Stock is read from the **stock ledger**, never the catalogue's cached copy
(`inventoryService.liveAvailabilityOf` for the view and the writes, `availableFor` for checkout; one
batched read per request), so a line cannot read as fitting and then be refused at checkout. A cart
reserves nothing: a sale can land between any read and any write, so checkout stays the real gate.

| Where                | When                                                              | What happens on a line that cannot be bought as it stands                                |
| -------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| **Checkout**         | `POST /cart/checkout`                                             | Refused (409), naming the line, the quantity asked for and `quantityAvailable`           |
| **Writes and merge** | `POST`/`PATCH /cart/items`, wishlist move-to-cart, merge, reorder | **Clamped**: the write succeeds at the most that can be bought, and `warnings[]` says so |
| **View**             | every answer that carries the cart                                | The line carries the product's own stock answer; a client polling `GET /cart` learns it  |

**The number is public.** `quantityAvailable` is the shopper's number (Shopify's
`ProductVariant.quantityAvailable`): the shelf, plus the room under the backorder cap for a product
open to backorder, or only the room for a preorder. Absent means no limit (an uncapped backorder),
`0` means it cannot be bought. What stays behind `read:StockLevel` is the raw `onHand`, `reserved`
and the movements ([Reading the shelf](../understand/defences/authorization.md)).

### The clamp

A write that asks for more than `quantityAvailable` still answers 200, with the line at the most
that can be bought (and never above `NODE_CART_LINE_MAX_QUANTITY`), plus a `warnings[]` entry, the
shape of Shopify's `CartWarning`: `{code, productId, requested, resulting}`.

| Code                           | Means                                                      |
| ------------------------------ | ---------------------------------------------------------- |
| `MERCHANDISE_NOT_ENOUGH_STOCK` | some can be bought, fewer than asked: the line holds that  |
| `MERCHANDISE_OUT_OF_STOCK`     | none can be bought (sold out, off sale): nothing was added |

The codes are spelled as Shopify spells them, a value another standard defines
([enum values](../build/openapi-workflow.md#generated-output-api-generated)). Every clamp is also logged at info.

- A line **above** the number (a sale lowered it) is never lowered by a write that did not ask for
  it: raising it stops at what it holds, lowering is always allowed.
- A new line that clamps to nothing is not created.
- The write reads stock first and then writes, so a sale can slip between the two. That is the
  accepted race; checkout is the gate.
- A write that changed nothing sends no usage event. One that was clamped reports what was
  written: `POST` the units it added, `PATCH` the quantity the line now holds.

`PATCH /cart/items/{productId}` of a line the cart does not hold stays a 404, not a stock matter.

## Line availability

Every signed-in cart line carries the product's **own** stock answer, the same words and numbers as
`GET /products/{id}/availability` ([inventory](./inventory.md#the-availability-reads)):

```json
{
    "productId": "…",
    "quantity": 3,
    "availability": "in_stock",
    "quantityAvailable": 12,
    "quantityBackordered": 1,
    "canIncrease": true
}
```

| Field                 | Means                                                                                                                             |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `availability`        | Google's four: `in_stock`, `out_of_stock`, `preorder`, `backorder`                                                                |
| `availabilityDate`    | the release date of a preorder, the restock date of a backorder                                                                   |
| `quantityAvailable`   | how many can be bought now; `0` exactly when `out_of_stock`; absent is no limit                                                   |
| `quantityBackordered` | units of THIS line that ship later (Magento's `qty_backordered`): a preorder's all, a backorder's past the shelf; absent for none |
| `canIncrease`         | `quantity` is below both the shop's line ceiling and `quantityAvailable`                                                          |

One meaning per word, so `out_of_stock` ⇔ `quantityAvailable: 0`, and that covers a product that is
hidden, deleted or off sale. A client tells those apart from the product details it already holds
(`purchasable: false`, a missing or `active: false` product, else sold out). "Too many in the line"
is `quantity > quantityAvailable`, worked out by the client the way Shopify does.

The judge is the server for the signed-in cart and the frontend, from the cached availability read,
for the guest cart. A guest cart cannot know `quantityBackordered` (no shelf is served), so "ships
later" appears after sign-in.

A line has no `removed`, `unavailable` or `insufficient_stock` any more. Checkout still names each
case for itself through its refusal ([checkout](./cart-checkout.md#which-lines-are-refused-and-as-what)).

A preorder product (`active && purchasable && releaseDate > now`, see
[products](./products.md#preorder)) is judged against its **allowance**, not the shelf, and a
released product kept on sale while out of stock (`allowBackorder`, see
[products](./products.md#backorder)) against the shelf **and** the room under the cap together;
inventory's availability read does both, so the cart does not repeat it.

| Shelf | Room on the cap | Reads          | `quantityAvailable` | A line of 3 holds `quantityBackordered` |
| ----- | --------------- | -------------- | ------------------- | --------------------------------------- |
| 5     | any             | `in_stock`     | 5 + room            | none                                    |
| 2     | 10              | `in_stock`     | 12                  | 1                                       |
| 0     | 10              | `backorder`    | 10                  | 3                                       |
| 0     | 0               | `out_of_stock` | 0                   | the line cannot be added                |

The judging order itself is pinned for both backends by `shared/cases/availability.cases.yaml`.

Adding a hidden product stays a 404 (`POST /cart/items`, a wishlist add, `PATCH /cart/items/{id}`): a new add
must not reveal that a hidden product exists. An off-sale product cannot be added either: its
`quantityAvailable` is 0, so the add succeeds with nothing added and a `MERCHANDISE_OUT_OF_STOCK`
warning. The states themselves are in [products](./products.md#product-states).

The cart answers two flags so a client holds no copy of the rule: each line's `canIncrease` and the
cart's `checkoutable` (not empty, and every line on sale, shown and no larger than its
`quantityAvailable`: the same verdict checkout's refusal reaches). A shipping method and an address
are separate steps and not part of it.

## Merging a guest cart

A cart built while signed out lives in the browser. At sign-in the client sends it in one call,
`POST /cart/merge`, and the cart folds it in by `POST /cart/items`' own rule: a product held in both
carts ends at the sum, capped at `NODE_CART_LINE_MAX_QUANTITY`. The answer is the cart as it now stands plus
**one result per submitted line, in request order**: what the guest asked for (`requested`), what the
cart holds now (`resulting`) and a `reason` when the two differ. A line stock held back is also named in
`warnings[]`, as for [`POST /cart/items`](#the-clamp).

```mermaid
sequenceDiagram
    participant FE as frontend
    participant API as POST /cart/merge
    participant P as products + ledger
    participant C as cart
    participant N as notifications
    FE->>API: guest lines + Idempotency-Key
    API->>P: one read of every product and its stock
    API->>C: read the cart, with its version
    loop each line, in order, in memory
        API->>API: sum, cap and stock clamp, on what the lines before left
    end
    API->>C: ONE write of every line, only if the version is unchanged
    API-->>N: cart.merge_refused, only for hidden or deleted products and lines the full cart refused
    API-->>FE: cart + one result per line
    FE->>FE: alert for every line that is not as asked
```

| Line                                             | Result                                                                    |
| ------------------------------------------------ | ------------------------------------------------------------------------- |
| a new product                                    | added; no `reason`                                                        |
| already in the cart                              | added to the line, `reason: summed`                                       |
| the sum passes the ceiling                       | the line stops at the ceiling, `reason: capped`                           |
| short                                            | added up to `quantityAvailable`, a `MERCHANDISE_NOT_ENOUGH_STOCK` warning |
| sold out, or taken off sale                      | nothing added, a `MERCHANDISE_OUT_OF_STOCK` warning                       |
| already held above what can be bought            | nothing added, no `reason`, a `MERCHANDISE_NOT_ENOUGH_STOCK` warning      |
| not shown by the catalogue (deleted or hidden)   | nothing added, `reason: removed`, one notification                        |
| a new product, and the cart holds the most lines | nothing added, `reason: cart_full`, one notification                      |

One bad line is a result, never a failure: the call answers 200 and the rest still land. The
request carries an `Idempotency-Key`, so a lost answer replays instead of adding twice (the server
keeps keys 24 hours).

**All lines land together or none do.** Every line is planned in memory, in request order (a product
listed twice sees its first line's result), then written in ONE `findOneAndUpdate` on the cart
document, filtered on the `__v` the plan was read at: the same optimistic guard checkout uses to
empty the cart. A cart that changed meanwhile fails the filter, so the cart is read and planned again
(three attempts, then an error). A failure therefore leaves the cart as it was, and a client that
resends after a 5xx under a new key cannot add a line twice. No transaction is needed, and the answer
is the document the write returned. Analytics events are sent after the write, one per line that
grew. `POST /cart/reorder` goes through the same write.

The `cart.merge_refused` notice is a courtesy to the shopper, not part of the merge: the names it
carries come from the products the plan already read, and a name lookup that fails is logged and
sends that line with no names, never a 500 for a cart that was already written.

## The pipeline

The arrows, in the order checkout walks them. [Checkout](./cart-checkout.md) draws the same
flow at step-by-step resolution, including the lost race.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 50}}}%%
flowchart LR
    A["POST /cart/checkout"] --> B["price the lines<br/><i>products</i>"]
    B --> C["resolve the address<br/><i>addresses</i>"]
    C --> D["price the shipping<br/><i>delivery</i>"]
    D --> E["reserve the units<br/><i>inventory</i>"]
    E -.->|"any line short"| R["refused<br/><i>every short line at once</i>"]
    E --> F["create the order<br/><i>orders</i>"]
    F --> G{"clearLinesIfUnchanged, in the order's transaction<br/><i>still the version we read?</i>"}
    G -->|yes| H["order and empty cart commit together · 201"]
    G -.->|no| I["lost the race<br/><i>nothing committed · 409</i>"]

    classDef step fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef guard fill:#ede9fe,stroke:#7c3aed,color:#111827;
    classDef done fill:#ccfbf1,stroke:#0f766e,color:#111827;
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#111827;
    class A,B,C,D,E,F step;
    class G guard;
    class H done;
    class R,I bad;
```

## Configuration

| Variable                                  | Default | What it does                                                                                                                                                                                                   |
| ----------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_CART_RETENTION_DAYS`                | `365`   | Days an untouched cart survives before the TTL index drops it                                                                                                                                                  |
| `NODE_CART_LINE_MAX_QUANTITY`             | `10`    | Most units one line may hold, 1 to 999. See [the story](#the-story)                                                                                                                                            |
| `NODE_CART_MAX_LINES`                     | `100`   | Most lines one cart may hold, 1 to 500. See [the story](#the-story)                                                                                                                                            |
| `NODE_MAX_OPEN_UNPAID_ORDERS_PER_ACCOUNT` | `2`     | How many unpaid (`pending`) orders one account may hold, whatever the payment method; each holds stock. Checkout refuses the next with 409 `CART_OPEN_ORDER_LIMIT_REACHED`. Admin `POST /orders` is not capped |

The open-order cap is a checkout rule, not an order rule: the error code, the message and the
checkout-only scope are all `cart`'s. Checkout asks `orders` for `openUnpaidOrderIds` and compares
the count itself. Parallel checkouts cannot slip past it, because only the one that clears the
cart's lines wins ([the race](./cart-checkout.md#the-race-and-why-it-is-a-409)).

## Moved here from the shared pages

What the shop said in the shared pages that is about this module. Each part names its source page, which now carries the text every tier shares.

### From `understand/data-protection.md`

#### Before consent: what the browser stores and sends

### From `understand/layers-quick-map.md`

Split by **what the operations do**, never by size alone. `cart` is the worked example:

| File          | What is in it                                                  |
| ------------- | -------------------------------------------------------------- |
| `view.ts`     | joining lines to products, and the shape the contract declares |
| `items.ts`    | reading a cart and changing what is in it                      |
| `checkout.ts` | turning a cart into an order, and the race that guards it      |
| `reorder.ts`  | building a new cart from a past order                          |
| `cleanup.ts`  | tearing down carts when a user or product is deleted           |

Inside `services/`, one file per flow, as `cart` does:

### From `understand/authorization.md`

| Audience     | When                                       | Holds                                              |
| ------------ | ------------------------------------------ | -------------------------------------------------- |
| `guest`      | no session                                 | the storefront: published products, the dictionary |
| `unverified` | a session, the account has no `verifiedAt` | the above, plus its own orders, payments, basket   |
| `customer`   | a session, the account has `verifiedAt`    | the above, plus `checkout:Cart`                    |

Using a basket needs no rule: every signed-in account shops, staff included, so the cart routes,
a reorder and a wishlist's move into the cart ask only for a signed-in session. Placing an order
and the card steps ask `checkout:Cart`, which answers an unproven address with `EMAIL_NOT_VERIFIED` ("confirm your email") instead of a bare
permissions error. An order's `actions.pay` is offered only to a caller who holds the checkout rule.

### From `understand/idempotency.md`

#### Why Mongo, not Redis

`compose.override.yaml` runs the cache with `--maxmemory-policy allkeys-lru`: under memory
pressure Redis evicts **any** key, including one written seconds ago with hours left on its TTL.
An evicted idempotency record does not fail loudly — it silently becomes a duplicate write, at
exactly the moment the system is under load and least able to notice. An idempotency ledger is a
source of truth, so — like every other durable, TTL-bound collection in this repo
(`auditlogs`, `carts`, `tasks`) — it lives in Mongo.

### From `understand/write-methods-post.md`

#### A line is written through its parent

A **line** is a part of a parent with no life of its own: a cart line, a saved product, a
back-in-stock request, an OAuth link, a task's note, a webhook subscription's secret. It is written through the
parent. It has no read of its own: where a line has a URL, that URL only adds, changes or removes
the line.

- The collection is `/items` when the parent holds one kind of line, the line's own noun when it
  has one (`/secrets`, `/links`), and the parent itself when it is nothing but the list.
- Every write answers **200 + the whole parent**: no 201, no `Location`, no GET of one line. A GET
  on the line collection is a 405 naming the writes; the parent's GET is the read.
- **A PUT never creates**, and a PATCH on a line the parent does not hold is a 404.
- A repeat is not an error for an add: adding what is saved is the same 200 and fires nothing
  twice. A cart add GROWS an existing line instead (Shopify, commercetools). Removing a line the
  parent does not hold is a 404. An append-only line (a note) has no identity to repeat on: each
  add appends one, and a retry is made safe by `Idempotency-Key` alone.
- Names: a line add is `create*` (`add*` for a cart line, which may grow instead), its removal
  `delete*` or `remove*`, its change `update*`.

Why: a 201 says a resource was created at a URL, and a line has no read of its own to name (RFC 9110
§9.3.3: a POST that creates SHOULD answer 201 with a `Location`, a SHOULD this API sets aside for a
line, with the reason here; §9.3.4 makes a PUT that creates a MUST-201). The parent is what the
client re-renders, so the parent is the answer (§15.3.1: a 200 carries "the result of the
action"). Medusa v2 (`POST`/`DELETE /store/carts/{id}/line-items[/{line_id}]`), BigCommerce
(`POST /carts/{id}/items`, `POST`/`DELETE /wishlists/{id}/items[/{item_id}]`), Shopify's
`cartLinesAdd`/`Update`/`Remove`, commercetools' cart update actions and Auth0's identity unlink
all answer the parent.

### From `understand/write-methods.md`

#### A line is written through its parent

A **line** is a part of a parent with no life of its own: a cart line, a saved product, a
back-in-stock request, an OAuth link, a task's note, a webhook subscription's secret. It is written through the
parent. It has no read of its own: where a line has a URL, that URL only adds, changes or removes
the line.

#### DELETE — remove

A `DELETE` has no body; one is refused with 415 (see [Content-Type: 415](products.md#content-type-415)).
Success is 204; 200 when the answer is the parent (a cart or wishlist line) or the list left; 202
when the removal is scheduled (`DELETE /account`). A webhook secret's removal is a 204 too: the
subscription is one read away. A `DELETE` answer is never tagged.

Why: RFC 9110 §15.5.5 says 404 means the target has no current representation. §13.1.1 allows a
2xx when the change was already applied to a representation that still exists, as after a lost
response, and the RFC ranks above Google's AIP-164, which answers NOT_FOUND for a repeated soft
delete (as does Solidus). The no-op success was chosen deliberately: a double-click is not an
error. GitHub answers 204 for remove-all-labels and 404 for one label that is missing; Shopify's
Ajax cart clear returns the empty cart. See
[`collection-delete`](../understand/api-standards.md#where-we-differ-and-why) for the collection form
against Google's AIP.

### From `understand/write-methods-conditional.md`

Not versioned: a resource with one owner or one field (an address in its book), no item read to take a
tag from (the cart), or its own concurrency rule (cart lines, stock, a task's status doors). A `PUT` or
`DELETE` with `If-Match` on one of those is simply not declared; the reasons are in
[`unversioned-writes`](../understand/api-standards.md#where-we-differ-and-why).

### From `understand/defences/business-logic.md`

#### Concurrency

### From `understand/analytics.md`

#### Product Analytics

Business events (signup, cart, checkout) leave the app through one helper, whichever provider receives them.

#### Why it is here

Product analytics answers **business** questions — "how many users abandon checkout?" — where
[Prometheus](../operate/prometheus.md) answers operational ones and [Tempo](../operate/tempo.md) answers
per-request ones. Signup, login, product view, cart, checkout and order events show where that
belongs without polluting every file.

#### Who sends which event {#who-sends-which-event}

| Kind                                                               | Sent by                                                    | Why                                                                              |
| ------------------------------------------------------------------ | ---------------------------------------------------------- | -------------------------------------------------------------------------------- |
| **Business facts** (cart, checkout, order, payment, signup, login) | The BE service that makes the fact true, never the browser | A fact must be exact, unblockable by an extension and unforgeable from a console |

**A method serving more than one meaning is split first, emitted second.** `getForView` and
`getForBadge` read the identical cart; only the first is a `cart_viewed` moment, and each is
its own named function rather than one function with a flag — a flag is one more thing a future
call site can get wrong, a name is not. The same shape applies to `addItem`/
`updateItemQuantity` (one write, two routes, two meanings) and to a shared read wrapped by a
dedicated caller-specific function (`getOwnProfile` beside the admin-shared `userService.getById`)
rather than an emit added to the shared function itself.

#### An outcome is a different event, not a property

`checkout_completed`/`checkout_failed` and `payment_succeeded`/`payment_declined` are pairs on
purpose, and must not be collapsed into one name plus an `outcome` property. The
[audit trail](../understand/events-and-logging.md) does the opposite — there `outcome` is a mandatory field and
never appears in the action name — because the two systems are asked different questions. Audit is
sliced **across** actions (_"show me everything that failed"_); analytics is counted **per name**
(_"how many reached this step"_), and Umami keys on the name. In audit the outcome is a _dimension_
of one action; in analytics it is a _different event_.

### From `understand/external-services.md`

A provider that cannot be configured must behave as if the route did not exist — loud (a 404 or a
clear refusal), never silently wrong. That rule is why an unset payment provider is a hard failure
rather than a checkout that quietly succeeds.

### From `understand/defences/authorization.md`

#### Trusting something the client controls

| Attack              | How it works                                    | This boilerplate                                                                                                                                                                       |
| ------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parameter tampering | `role=admin` or `userId=…` in the body, trusted | The buyer is `authContext.id`, never a body field. Naming someone else's address refuses the checkout before anything is written — `cart/services/checkout.ts`, `addresses/service.ts` |

### From `understand/modules.md`

#### The bus is not transactional, and must not be made so

That last sentence has a consequence worth stating outright, because it looks like a bug the first
time you meet it: if cart cleanup throws while a product is being hard-deleted, **the product is
still deleted and the orphaned cart lines stay**.

### From `understand/mongodb-mongoose.md`

#### A time limit on every query

- **Global and late.** It is a Mongoose option read when a query runs, not a plugin applied when a
  schema compiles, so there is no load order to get wrong.
- **Opting into more.** A query that names its own limit keeps it, `0` meaning none:
  `.maxTimeMS(60_000)`. The scheduled jobs go through `startJob()`, which sets the longer
  `JOB_MAX_TIME_MS` (10 min) for every query they run.
- **What it cannot reach.** `save`, `insertMany`, `bulkWrite`, `updateOne`/`updateMany`/
  `deleteMany` and raw `collection.*` calls. The writes are accepted, with a comment at each site;
  the raw reads (`db:sync`'s duplicate scan, the demo snapshot) set a limit by hand. A
  multi-document write is out of reach on purpose: a kill mid-way would leave the rows already
  visited changed and the rest not. Do not name a `maxTimeMS` on one.
- **What a kill answers.** `503` with the code `QUERY_TIMEOUT` and a `Retry-After` hint (the
  server is busy, not broken), one `error` log line (`<operation> - Query timed out`) and
  `query_timeouts_total`. A keyed write stores that 503, so the checkout screen treats it like a
  500 and re-reads the cart.
- **Tests** run with a ceiling a busy host cannot trip (`tests/support/setup-environment.ts`);
  `tests/integration/persistence/query-time-limit.test.ts` proves the server really kills a slow
  find and a slow aggregate.

### From `build/contract-fragmentation-other-bundles.md`

Nothing is published across the repos: the paired frontend sends only its own browser events, straight to Umami, and lists them in its `boilerplate-vue-frontend/docs/operate/umami.md`;
it sends none of the backend's names. Every backend name in the shared Umami website is written in exactly one
place — a module's `analytics.ts`. A single catalogue shared by both sides would say which names
EXIST and never which side EMITS them, which is how one add-to-cart once counted twice.

### From `understand/modules-graph.md`

#### The dependency graph

Every arrow is an import across a module boundary, through the target's barrel. `cart` is the
busiest node on the graph — its edges are on [the map](start.md#the-map) — and that is not
a smell to refactor away: a checkout is the one operation that genuinely needs the catalogue, the
customer, the order it becomes, the method and address it ships to, and the payment that settles it.
`access` and `shop` sit at the opposite end: reached by several modules, `access` reaching none and
`shop` only `account`.

```mermaid
%%{init: {'sequence': {'mirrorActors': false}}}%%
sequenceDiagram
    participant P as products
    participant B as kernel/events
    participant C as cart
    Note over C,P: cart → products is the only IMPORT
    Note over P: row deleted + outbox row, one transaction
    P->>B: the relay emits 'product.deleted'
    B->>C: handler (awaited)
    C-->>B: cart lines removed
    B-->>P: all handlers settled
    Note over P: a handler that threw is retried by the relay
```

#### The bus is not transactional, and must not be made so

That last sentence has a consequence worth stating outright, because it looks like a bug the first
time you meet it: if cart cleanup throws while a product is being hard-deleted, **the product is
still deleted and the orphaned cart lines stay**.

### From `build/concurrency-testing.md`

#### File map

### From `build/openapi-workflow.md`

A domain verb is used only where CRUD would mislead: `revoke`, `cancel`, `unlink`, `clear`,
`lift`, `place`, `assign`, `mark`, `override`, `resend`, `set`, `correct`, `dismiss`, `logout`,
`request`, and `add` for the cart line (the POST grows an existing line).

### From `understand/request-input.md`

Every domain that deletes a persisted record offers the same two spellings (`?hardDelete=true` and `/{id}/hard`), and offers them for
the same reason: the shape is a property of the domain, not a decision three route files each make.
Products, users and orders all do. Cart and tasks do not, and that is a decision rather than an
omission — a cart line is session-scoped, so there is no record to keep, and `deleteCartItem`
narrows its declaration to `['params']` to say so.

### From `build/load-testing.md`

| Command                  | Script        | What it does                                                        |
| ------------------------ | ------------- | ------------------------------------------------------------------- |
| `npm run bench checkout` | `checkout.js` | the write path: log in, fill a cart, check out (throwaway database) |

`BASE_URL` is passed into k6, so `BASE_URL=https://staging.example npm run bench browse` aims it
elsewhere. Unset, it is `http://localhost:` plus `NODE_PORT` (3000 when that is unset too). The second
argument becomes `TARGET_PATH`, which only `hit` reads. `TOKEN` and `VUS`/`DURATION` are passed through
when set, and `VUS`/`DURATION` apply to `hit` only: the other two set their own stages. `checkout`
also reads `K6_EMAIL` and `K6_PASSWORD`.

### From `understand/tools-explained.md`

**In this repo.** Example events (login, product view, checkout) are emitted from controllers through one helper, and `NODE_ANALYTICS_PROVIDER` decides which backend receives them: Umami (the default, self-hosted next to the app), PostHog, or none.

### From `build/module-removal.md`

#### What to clean up by hand

- **A test that imports the removed module is deleted**, and so is every test that imports one of
  those — `tests/support` helpers included. A test may also say `// requires-module: a, b` on a line
  of its own when it drives the kernel through a module's subjects without importing it
  (`tests/support/checkout-as.ts` does this for `cart`: it posts to the route without importing it).
  `git grep "requires-module:.*\bcart\b"` finds them. The backend has no checker for that header,
  and none is added: it is the grep target, nothing more. The seed harness (`scenarios/`) and the
  operator scripts (`scripts/ops`, `scripts/db`) need the same pass.
- **The shared authorization files lose the module's keys.** The module's own
  `authorization-roles.yaml` goes with its folder, with its grants and roles. Clear the removed sets,
  and the comment above each, from `shared/rules/authorization-roles.root.yaml` and from the other
  modules' files (`shop`'s `warehouse` lists sets of other modules), and drop every case in
  `shared/cases/authorization.cases.yaml` about a subject only that module declared.
  `npm run regenerate` then rebuilds `shared/rules/authorization-roles.yaml`.
- **The shared link rows go with the module's folder.** Its `frontend-links.yaml` holds the mail
  links, staff pages and static pages it owns, and `npm run regenerate` rebuilds
  `shared/rules/frontend-links.yaml` without them. A surviving module that reads one of those rows
  (`ownLinkRows` in its config) fails at boot naming the row, so it is found by starting the app.
- **The module's cookie rows go with its folder.** Its `cookies.yaml` holds the cookies it sets, and
  `npm run regenerate` rebuilds `shared/rules/cookies.yaml` (and so the frontend's privacy table, after
  `sync:frontend`) without them. Code that still reads one of those names stops compiling.
- **The alert rules on the module's own metrics go**, with their `promtool` cases. A module's own
  `alerts.yaml` and `alerts.test.yaml` go with its folder; clear what the root files still read
  (`docker/observability/prometheus.alert-rules*.root.yaml`), and `npm run regenerate` rebuilds the
  two alert files from them. A metric is the module's when only its folder registers it.
- **The shared validation labels only its fields used go** (`validation.attributes` in
  `shared/locales/*.json`): a field its contract names that no surviving request carries.
- **The scenario files go with it**: `scenarios/<name>.ts` (its fixtures),
  `scenarios/values/<name>.ts` (its example values for the generated client collections) and
  `scenarios/support/doubles/<name>/`. Nothing is edited to unlist them — the registries that
  collected them are generated from the files on disk, see
  [the scenario registries](../build/demo-profile.md#the-scenario-registries-are-generated).

Writing a test that survives this is one rule: **a test that needs a module to say something says so
in its imports, and a core test never borrows one as sample data.** A test about a core
module that also has shop cases keeps those cases in a file of their own (`shop.contract.test.ts`,
`checkout.test.ts`), so deleting the module removes exactly them. A sweep with an exact expected set filters it
through `isDeployed(<module>)` from `@tests/paths`, and a canary floor is `≥ 1` against the disk
(see below).

### From `build/dependency-graph.md`

#### Cycles

`.dependency-cruiser.modules.cjs`, wired into the same `npm run check` script, is the rule
that DOES see it: `scope: 'folder'` aggregates every file into its `src/modules/<name>` folder
first, then runs cycle detection over the folders — so two modules that reach each other through
different files, several hops apart, still fail here even though no single file-level rule in
`.dependency-cruiser.cjs` was ever broken. `account ↔ cart` was exactly this shape before the
address book moved into its own module: `cart`'s checkout imported `account` for one function,
`account`'s data export imported `cart` for another, and neither import broke a per-file rule on
its own.

### From `understand/layers.md`

Two modules that each need the other are not a dependency pair. Either they are one module, or the
reverse edge becomes a domain event — see `src/kernel/events.ts`, and the catalogue/cart pair for
the worked example.

### From `understand/strategic-ddd.md`

#### 2. Context map — how a module reaches its siblings

| Kind                 | What it means                                                       | Cost when the upstream changes                   | Example           |
| -------------------- | ------------------------------------------------------------------- | ------------------------------------------------ | ----------------- |
| `conformist`         | reads the upstream's records as they are, no translation, no say    | **high** — the shape is your shape too           | `cart → products` |
| `customer-supplier`  | asks the upstream to _do_ something; its surface answers the demand | medium — the call survives, the payload may not  | `cart → orders`   |
| `published-language` | receives vocabulary, not records: pure functions over plain data    | **low** — neither side knows the other's storage | `cart → delivery` |
| `shared-kernel`      | both read and write the same model                                  | **highest** — every change agreed twice          | `account → users` |

### From `understand/request-flow-errors.md`

- **Path → 404.** The URL _is_ the resource asked for, so a broken one points at nothing, and the
  answer cannot tell a caller which ids this API issues. `requireId`
  (`src/infrastructure/http/ids.ts`) is the one check, called by every shared controller factory and
  by every hand-written controller with an id in its path, before the database is asked. It takes
  the module's own not-found copy, which is what makes the two answers byte-identical.
  A well-formed id comes back in its stored, lower-case spelling, so `/users/65DC…` and `/users/65dc…` are
  one record to every check after it.
- **Field → 422 naming the field.** A body or query value is an argument, and a bad argument is a
  validation error that says which one. `parseBody` walks the request schema for the contract's `Id`
  fields (found by the shared pattern) and refuses each that is not an ObjectId, in the same list
  as every other bad field — so a body with a bad `quantity` and a bad `items.1.productId` reports
  both. A well-formed id comes back from `parseBody` in its stored, lower-case spelling.
- **The contract's `Id`** is `minLength: 1`, `maxLength: 64`, `pattern: '^[0-9A-Za-z_-]+$'`: a
  storage-neutral bound (OWASP API4:2023, bound every string input) that fits an ObjectId, a ULID
  and a UUID, so the paired twin and the frontend's response validation keep working. The ObjectId
  rule is this backend's alone and never reaches the contract.
- **Why not 404 everywhere.** A 404 on `POST /cart/items` reads like a mistyped path, it cannot name the
  field (one body can carry several ids), and `quantity: -1` is already a 422 naming its field.

### From `build/testing-quickstart.md`

#### Every command, and when to reach for it

| Command                  | Answers                                             | Time      | Gate?      |
| ------------------------ | --------------------------------------------------- | --------- | ---------- |
| `bench browse\|checkout` | Does it hold up under ramping load, with a verdict? | ~70s each | ❌ by hand |

#### Performance

```bash
npm run bench            # k6: one endpoint, flat load, reports numbers
npm run bench browse     # k6: ramping load, several endpoints, PASSES OR FAILS
npm run bench checkout   # the write path — login, cart, checkout under contention
```

### From `understand/start.md`

#### A **barrel** is a file that only re-exports

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 35, 'rankSpacing': 45}}}%%
flowchart LR
    SIB["📦 <b>orders</b><br/><i>a sibling domain</i>"]
    B["<b>index.ts</b><br/>the barrel<br/><i>no logic — just re-exports</i>"]
    S["service.ts"]
    R["repository.ts"]
    M["model.ts"]

    SIB ==>|"import { cartService }<br/>from '@modules/cart'"| B
    B -.-> S
    B -.-> R
    B -.-> M
    SIB -->|"❌ blocked by lint"| R

    classDef dom fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef barrel fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef inner fill:#f1f5f9,stroke:#64748b,color:#111827;
    class SIB dom;
    class B barrel;
    class S,R,M inner;
```

### From `understand/domain-layer.md`

#### 4. Where this repo stands

| Concept       | Where                                                    |
| ------------- | -------------------------------------------------------- |
| Domain events | `kernel/events.ts` — `products` emits, `cart` subscribes |

### From `build/testing-and-docs-not-done.md`

#### Performance budgets, soak runs and query-shape tests

**What exists.** Load can be applied by hand: `npm run bench` (one URL) and
`npm run bench browse|checkout` (the scripts in `tests/load/`). None of it runs in CI or
asserts a budget; that is what the rest of this entry is about.

### From `build/mutation-testing.md`

```ts
// src/modules/cart/repository.ts
if (attemptsLeft <= 1 || !isDuplicateKey(error)) throw error;
```

### From `build/integration-testing.md`

#### What it covers

- **Routing and gates** — `app-health.test.ts` (`GET /`, unknown route, the observability routes without auth answering `401`, not `404` or `500`), `access.test.ts`, `cors.test.ts`, `security-middleware.test.ts`
- **Money and stock across modules** — `checkout-money-reconciliation.test.ts`, `refund-webhook.test.ts`
- **Races** — `tests/integration/concurrency/` and each module's own, see [Concurrency Testing](../build/concurrency-testing.md)
- **Persistence and the outbox** — `tests/integration/persistence/`, `tests/integration/kernel/`
- **Scenarios and scripts** — `tests/integration/scenarios/`, `tests/integration/scripts/`

## Read next

- [Checkout](./cart-checkout.md) — the flow, step by step
- [`orders`](./orders.md) — what a checkout produces
- [`inventory`](./inventory.md) — who holds the units while a checkout runs
- [Redis Cache](../understand/redis-cache.md) — why the cart is not in it
- [Strategic DDD](../understand/strategic-ddd.md) — reading a busy context map
