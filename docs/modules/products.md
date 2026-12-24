---
type: concept
audience: [developer]
---

# products

The catalogue, its search surface and its cache.

::: tip At a glance
**Owns** — the catalogue: what the shop sells. It holds no stock: [`inventory`](./inventory.md) owns the
counters and answers every question about stock.
**Depends on** — only [`shop`](./shop.md), for the currency. It is the leaf several domains read as it is.
**Breaks if you change** — `productSchema`. `orders` embeds it, so an order's history is literally this shape.
:::

## Its neighbourhood

<!-- module-graph:products:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    products["products<br/><i>this module</i>"]
    cart["cart"]
    delivery["delivery"]
    inventory["inventory"]
    orders["orders"]
    shop["shop"]
    shop_tasks["shop-tasks"]
    stock_alerts["stock-alerts"]
    tax_rules["tax-rules"]
    wishlist["wishlist"]

    cart --> products
    delivery --> products
    inventory --> products
    orders --> products
    shop_tasks --> products
    stock_alerts --> products
    wishlist --> products
    products --> shop
    products --> tax_rules
    products -. "product.deleted" .-> cart
    products -. "product.release_date_changed" .-> delivery
    products -. "product.restock_date_changed" .-> delivery
    products -. "product.created" .-> inventory
    products -. "product.deleted" .-> inventory
    products -. "product.terms_changed" .-> inventory
    products -. "product.deleted" .-> stock_alerts
    products -. "product.deleted" .-> wishlist

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class cart,orders core;
    class delivery,inventory,shop,shop_tasks,stock_alerts,tax_rules,wishlist supporting;
    class products centre;
```

<!-- module-graph:products:end -->

## Who can do what

Every rule this module declares and who holds it, role by role. The rule is what a route guard asks for; the set is what a role lists.

The client does not re-derive these: every `Product` carries `actions { update, delete, restore, hardDelete }`, the server's answer for the caller (`update` needs `update:Product` and `update:Translation`; `restore` also needs the product to be soft-deleted). A caller answered from the cache shared with guests gets all `false`; see [Capabilities](../understand/tactical-ddd.md#_2-capabilities-the-server-answers-what-a-client-may-do).

<!-- permissions:start -->

| Rule              | Set                 | `guest` | `unverified` | `customer` | `manager` | `warehouse` | `support` | `editor` | `moderator` | `admin` | `operator` | Credential | What it lets them do                                                             |
| ----------------- | ------------------- | ------- | ------------ | ---------- | --------- | ----------- | --------- | -------- | ----------- | ------- | ---------- | ---------- | -------------------------------------------------------------------------------- |
| `read:Product`    | `ProductStorefront` | ✅      | ✅           | ✅         | ✅        | ✅          | ✅        | ✅       | ✅          | ✅      | —          | ✅         | Read active, undeleted products — the storefront's own view.                     |
| `readAll:Product` | `ProductDisplay`    | —       | —            | —          | ✅        | ✅          | —         | ✅       | —           | ✅      | —          | ✅         | Read every product regardless of publish state — what staff need to see a draft. |
| `create:Product`  | `ProductManagement` | —       | —            | —          | ✅        | —           | —         | ✅       | —           | ✅      | —          | ✅         | Add a product to the catalogue.                                                  |
| `update:Product`  | `ProductManagement` | —       | —            | —          | ✅        | —           | —         | ✅       | —           | ✅      | —          | ✅         | Change a product, including its price and its published state.                   |
| `delete:Product`  | `ProductManagement` | —       | —            | —          | ✅        | —           | —         | ✅       | —           | ✅      | —          | ✅         | Remove a product. Separate from update because the blast radius is.              |

✅ held · `own` only the caller’s own rows · ⚡c / ⚡s needs a freshly proved session (critical / sensitive) ·
Credential: ✅ when an API key or a personal token can hold the rule, ✅ not `kind` when that kind cannot, — when none can (a tier without a credential module makes none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.generated.yaml`, asked of the
evaluator — [Authorization](../understand/authorization.md) explains the model.

<!-- permissions:end -->

## The story

The catalogue is the model every other context conforms to rather than translates. A cart line, an
order item, a stock movement — each is a statement about a product, which is why this module is
`core` despite doing nothing more interesting than CRUD.

**It depends on almost nothing, deliberately** — [`shop`](./shop.md), for the currency, and no more. Products genuinely needs
something back: when a product disappears, every cart and wishlist holding it has to drop the
reference. As an import that would be a cycle. As `product.deleted` it is products announcing and
two modules listening, and the arrow still points one way.

::: warning The product holds no stock
There is no `onHand`, `reserved` or allowance on the product document, and no copy of one.
[`inventory`](./inventory.md) owns the counters in its own collection, and a shopper's stock signal is its availability read
([why](./inventory.md#why-products-holds-no-stock)).
:::

**The product answer carries no stock, for anyone.** No counter, no `inStock`, `lowStock`, `buyable`,
`preorder` or `backorder`: the answer is the same for every role, apart from what a role may see at
all (the `actions` it holds, the `translations` a translator reads). A shopper's stock signal is the
availability read below; a stock reader's counters are `GET /inventory/levels/{productId}`
(`read:StockLevel`). The raw counters tell a competitor how fast a line sells, so they stay behind
that key; how many a shopper can buy (`quantityAvailable`) is public, on the availability read.

**Availability is its own read.** What a shopper is told about stock (`availability`, `availabilityDate`)
is answered by [`inventory`](./inventory.md#the-availability-reads) under `/products/{id}/availability`
and `/products/availability`, with a one-minute cache of its own, from the rule `availabilityOf` in
`domain/availability.ts`. This module announces `product.terms_changed` through the outbox when an
edit moves `purchasable`, `allowBackorder`, `active`, `releaseDate` or `restockDate`, and on a
restore, so that cache is cleared; it knows nothing else about it.

**The details are cached for an hour, and the browser always re-checks.** `GET /products/{id}`, `GET /products`
and `POST /products/search` stay in Redis for an hour, cleared by the global `products` tag on any
staff edit (a product write, a translation save, an image upload). A stock move clears nothing
here: the answer holds no stock, so a sale cannot make it stale. The browser is sent
`public, no-cache` (the contract's `x-cache: revalidate`), so it asks every time and gets a `304`
while the ETag still matches. The one `cacheProductsSearch` declaration serves both spellings of the list;
the `POST` answers `no-store` whatever it is told. The rule behind this is
[What a cached answer may carry](../understand/api-standards.md#what-a-cached-answer-may-carry).

**A new product has no stock.** `POST /products` takes no `onHand` (a body naming one is refused
`422`): stock is not a product field, and units enter only through `POST /inventory/levels/{productId}/receive`, which
leaves a ledger row and needs `create:StockMovement`. The product form of a caller who holds that key
creates the product and then receives the opening count with an `Idempotency-Key`; if the second
call fails the product stays at zero, a valid state, and the page says to add stock from Inventory.

**An edit says what it changed.** `admin.product.updated` carries `metadata.changes` with `{ from, to }`
for every non-text field an update (PUT or PATCH) actually moved, an absent key meaning unset: `price`,
`taxClass`, `active`, `purchasable`, `allowBackorder`, `weight`, `requiresShipping`,
`noWithdrawal`, `sku`, `categories`, `tags`, `releaseDate` and `restockDate`. Those decide what a
buyer pays, what VAT is charged, what shipping weighs, the buyer's right of withdrawal and whether
the product is published or on sale, so "who removed the withdrawal right on Tuesday" and "lower,
sell, restore" are readable from the audit trail instead of rebuilt from frozen order lines.
Free text and the picture are recorded by name only, as `metadata.changedFields` (`title`,
`description`, `image`): the trail never copies catalogue prose. Both come from the shared `auditChanges`
(`infrastructure/observability/audit-changes.ts`), which audits an explicit allowlist: a field added
later is invisible until someone files it under "by value" or "by name". A value sent unchanged, or
a field left out, writes nothing.

Deletion is soft by default: it stamps `deletedAt` (and leaves `active` alone), with a restore route, because an order that
embedded a product still has to render months later. An admin can still ask for a hard delete
(`hardDelete: true`), which destroys the row outright — see
[Hiding, taking off sale, removing](#hiding-taking-off-sale-removing) for what a hard delete
means for the rest of the shop. The `active: 1, deletedAt: 1` index is what makes the public list
cheap while the admin list can still see everything.

## What is cached, and what clears it

The product details (`GET /products/{id}`, the list and search) are the one hot, public entry set
that staff edit: Redis keeps them for the hour, any staff edit clears the whole `products` tag, and
the browser is sent `public, no-cache` so it re-checks and gets a `304` instead of holding a copy no
clear can reach. They carry no stock, so a stock move leaves them alone. Stock is
[`inventory`'s availability read](../modules/inventory.md#the-availability-reads), with its own
per-product entry that is deleted on every change and expires after 60 seconds. The rule that
decides which fields may ride in which kind of answer is in [API standards](../understand/api-standards.md#what-a-cached-answer-may-carry).

## Product states {#product-states}

Three independent questions, three fields. Stock is the third axis and is unchanged.

Full detail: [Product states and backorder](./products-states.md#product-states).

### Preorder {#preorder}

See [Product states and backorder](./products-states.md#preorder).

## Backorder {#backorder}

A released product the shop keeps selling while it is out of stock. Three fields and one derived flag:

Full detail: [Product states and backorder](./products-states.md#backorder).

## The pipeline

A delete is the interesting path, because it is the one that has to reach back into modules this
one may not import.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 55}}}%%
flowchart LR
    D["admin deletes<br/><i>soft: deletedAt</i>"] --> R["the row stays<br/><i>an order from March still renders</i>"]
    D --> C["Redis cache invalidated"]
    D -. "product.deleted" .-> CA["cart<br/><i>drops the line</i>"]
    D -. "product.deleted" .-> WI["wishlist<br/><i>drops the line</i>"]

    classDef own fill:#ede9fe,stroke:#7c3aed,color:#111827;
    classDef peer fill:#dbeafe,stroke:#2563eb,color:#111827;
    class D,R,C own;
    class CA,WI peer;
```

## Hiding, taking off sale, removing

Hiding (`active: false`), taking off sale (`purchasable: false`) and removing (soft or hard delete)
all mean the product can no longer be **newly** sold. None of them reaches back into an order
already placed, and none of them cancels one: an order is a contract snapshot, and the only
automatic cancel is an unpaid order timing out (the reservation expiry, in
[`inventory`](./inventory-reservations.md) and [`orders`](./orders.md)).

- [`inventory`](./inventory.md) deletes the product's `stocklevels` row on a hard delete; hiding
  and taking off sale leave the counters alone, since the product still exists and might come back.
- `orders` and `payments` do nothing: an order placed while the product was sellable treats it as
  present afterwards. It stays `pending`, nobody is emailed, and the buyer can still pay it, by card
  or offline. A real problem with such an order is an admin's to cancel by hand. No event is emitted
  for hiding or taking off sale: nothing would listen.
- `product.deleted` is written to the [outbox](../understand/outbox.md) in the transaction that deletes
  (soft or hard, `aggregateId` = the product), so it exists exactly when the delete committed and
  is retried until every subscriber has handled it. The cascade lands just after the response.
- Only a delete pulls lines. `cart` and `wishlist` drop the line and announce whose lists held it,
  so [`notifications`](./notifications.md) can tell those users. `product.deleted` carries `titles`
  (the name in every language, locale → title) for exactly that: it is read before a hard delete
  drops the translation rows, because once the event fires the product is gone and nothing else
  could name it. A soft delete carries them too.
- A **hidden** product's line stays in the cart and the wishlist, reads `out_of_stock` with
  `quantityAvailable: 0` (the client tells it apart from the product details it holds), and comes
  back to its stock answer if the product is shown again. An **off-sale** product's line stays too
  and reads the same; a new add of one succeeds with nothing added and a warning.
- `cart`'s checkout refuses both. A hidden or deleted product answers `CART_PRODUCT_UNAVAILABLE`;
  an off-sale one joins the stock refusal `CART_INSUFFICIENT_STOCK`. Each carries `details.lines`
  naming exactly which lines are affected (with `quantityAvailable` on the stock refusal), instead of
  leaving the client to work it out. That guard is about a NEW purchase; once an order exists the
  product counts as present.

## Tax class and rate

A product carries a `taxClass`: a name, not a rate. The names are `shared/rules/vat.yaml` (the
Directive's: `standard`, `reduced`, `second_reduced`, `super_reduced`, and `zero`); absent means
`standard`. The rate is the shop's dated entry for the class, read from [`tax-rules`](./tax-rules.md)
by `resolveTaxRate` the moment an order freezes its lines, so a product page never quotes a rate and a
later rate change never moves a placed order. `zero` is always 0 and needs no entry.

A class with no rate in force cannot be sold: checkout and a staff order are refused before anything
is held (`CART_TAX_RATE_MISSING`, `ORDER_TAX_RATE_MISSING`), see
[When a class has no rate](./tax-rules.md#when-a-class-has-no-rate). There are no VAT environment variables any more.

### Why a product at 0 % says why {#vat-category}

A product whose class gives 0 % on the day (`zero`, or a class whose rate is 0) names its own `vatCategory` and, for an exempt one, a
`vatExemptionReason`: `E` for goods the law exempts (a key of the country's exemption reasons), `Z` for zero-rated goods taxed at 0 %. A class above 0 % carries
neither. Only the categories the country allows are accepted (`tax-rules`' country setting), and a reason must be one in force today; the product
write is refused with a field error otherwise. The pair is **frozen onto the order line at checkout**, and
[the tax point](./orders.md#the-tax-point) may change it at payment.

`GET /products/tax-options` (`update:Product`) answers today's choices for the product form: the classes with their rate today (`zero`
always 0), the categories a class at 0 % may carry, and the exemption reasons in force, one per key. It exists so an editor needs no
`read:TaxRule`: the VAT-rules lists are admin-only. It answers today's values only.

## Configuration

| Variable                     | Default         | Meaning                                                                                                                                                         |
| ---------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_FRONTEND_LINK_PRODUCT` | `products/{id}` | Path of a product page under the language, `{id}` replaced by the product's id. The sitemap and the back-in-stock mail both link through it (`productPagePath`) |
| `NODE_LOW_STOCK_THRESHOLD`   | `5`             | Availability at or under which a product counts as running low. Read by `inventory` alone, for its stock board (`inventoryConfig`), not by `products`           |

Both are read per call from one slice (`config.ts`), which parses a set value through a
whole-string-decimal grammar and refuses anything outside `[0, 1)` — at boot, and by the slice itself
on its one parse — so a value the gate accepts is never one the reader would then silently fall back on. `resolveTaxRate` (`./tax`) is the one place either rate is resolved for a
product; `orders` freezes the result onto an order line at checkout and never reads a rate itself.

The shop's one currency (`NODE_DEFAULT_CURRENCY`) belongs to [shop](./shop.md), which publishes it on
`GET /shop`. A create form has no product yet to read `currency` from, and needs it to size the price
input to that currency's minor unit. Read through `shopCurrency()`.

A price may have no more decimal places than that currency's minor unit (ISO 4217, pinned in
`domain-primitives/money.ts`): 19.999 EUR is a 422 on create, `PUT` and `PATCH`, because it would be
stored as typed and charged as 20.00. The price is stored as a `Decimal128`
([Money at rest](../understand/tactical-ddd-money.md#at-rest-decimal128)); the API still sends a plain number.

## The sitemap {#the-sitemap}

`products` registers a `sitemapSources` entry, `products` (`src/modules/products/sitemap.ts`): the
public catalogue (active and not deleted), each product at `productPagePath`, oldest id first.
`lastmod` is the product's `updatedAt`, which a translation edit moves and a sale does not. The
[sitemap](./sitemap.md) imports nothing from here: it reads the source through the registry.

## Translated content

The product's own `title`/`description` ARE the default language (`NODE_FALLBACK_LOCALE`), the way
Shopify, Medusa, Saleor and Magento hold it. The other languages live as per-locale rows in the
`translations` collection [`locales`](./locales.md) owns (`entityType: 'product'`): one row per
language, none for the default. A leftover row in the default language is ignored by every read.

Every read resolves them onto the wire shape: `search()` and `getById()` in
`src/modules/products/services/{search,read}.ts` call `applyTranslations('product', …)`, which overlays the
caller's negotiated language chain — exact tag, base language — over the product's own text (the
fallback) in an already-serialized page, in one batched query. The language is the one the API negotiated from
`Accept-Language` among the languages that are switched on, a deployed file or a registered row
([one language per request](../understand/i18n.md#one-language-per-request)), not the raw header; text in
a language that is switched off is never part of the chain, except a staff preview
([a draft language](./locales.md#a-draft-language)). See
[Internationalisation](../understand/i18n.md#tier-3-user-authored-content) for the resolve/fallback path.

::: warning The document's own `title`/`description` are the default language
`productSchema`'s `title`/`description` (`src/modules/products/model.ts`) are the source text:
what a read returns when no row overlays it, what free-text search and the title sort run on
(`productRepository`'s `createRepository` call, its `searchable.text`/`regex` options), and what
every translation row's `sourceDigest` is taken from. Title sort and search therefore use the
default language only, as Shopify's do on the original title. [`inventory`](./inventory.md)'s stock
board does not join against it — it composes its own `stocklevels` read with a separate call to this
module for titles, the same "the service is the door" rule everything else here follows.
Search also unions the translation rows of the caller's language, so an Italian word finds the product.
:::

### Writing translated content

`POST /products`, `PUT /products/{id}` and `PATCH /products/{id}` take the default language as
top-level `title`/`description`, plus a `translations` map keyed by locale for the OTHER languages.
It is one save. `title` is required on `POST` and `PUT`; `translations` may be left out of a `POST`.
A `PUT` states the whole map, like every other field: a locale it omits is deleted, and `{}` deletes
them all; `description: null` (or omitting it) clears the default description. On `PATCH` every key
is optional and `translations` merges: an absent key leaves that locale untouched, an object merges
field by field, and `null` deletes the row. A default-language key in `translations`, `null`
included, is a 422 (`translations.en`): that language is the top-level text.
`src/modules/products/services/translated-write.ts`'s `create`/`updateById` validate the whole batch
(`planTranslations`, the `@kernel/translation` port) before writing anything, then write the
product and its rows in the same operation, the product first: a row whose own text is new or
changed is stamped with the digest of the text the save left on the product, so it is current.
A row the save re-sends unchanged keeps its stored digest, so it stays `outdated` on the generic
door's read until someone changes it: an edit form sends every row back, and must not mark them
all current by doing so.

`GET /products/{id}` adds `translations` (every other language, drafts included) and `source` (the
stored default-language text) for a caller holding `read:Translation` — what the editor's form
populates itself from — while `title`/`description` stay the caller's resolved language, which is
why the form reads `source`. What the caller may see shapes the body; there is no separate staff
URL, and a shopper never gets either field. Such a caller never reads or fills the shared cache
entry (`cacheScopeKey`), because a custom API key can hold `read:Translation` alone.

This is a different door from the generic one — see
[`locales`](./locales.md#the-generic-translations-door-and-why-it-s-not-the-only-one): only
`/products/{id}`
may also touch price, stock flags and the image.

### Order line snapshots freeze the resolved words

An order line embeds a product snapshot at the buyer's locale rather than a live reference, and
freezes which locale it was resolved into alongside it — `orderLineProductSchema` and
`OrderDocumentItem.locale` in `src/modules/orders/model.ts`. `src/modules/orders/services/`'s
snapshot resolver does the resolving, bound explicitly to the buyer's locale with `runWithLocale`
rather than read off the ambient request context, since the order being created is not always the
buyer's own request.

## Why its search id is parsed before the database

Every branch of this check exists so that something describing the CALLER is not reported as a server
fault. `POST /products/search` is public and takes an `id` filter, so `{"id": ""}` must not become
an **unauthenticated** request producing a server error — an availability signal as much as a
correctness one.

## Creating a product is multipart {#the-product-create-is-multipart}

`POST /products` takes its key after `upload.image()`, because multipart fields exist only once
multer has parsed them. Three limits come with that:

- The image is not in the fingerprint (`fingerprintOf` hashes the method, the path and
  `request.body`): the same key with a different image replays the first product.
- `translations` arrive as one JSON string in a multipart body. A byte-identical retry matches; a
  client that re-serialises it gets the mismatch refusal (422).
- A replayed 201 leaves its upload behind: `releaseUnclaimedUpload` cleans only on a 4xx or 5xx. The
  orphan sweep (files older than an hour) and the quarantine reaper (24 hours) remove it. The SKU
  index stays the secondary key.

## Translations and the edit revision {#translations-and-the-edit-revision}

The translations of an entity are fenced on the OWNER's counter (the product's or the note's
`editRevision`), not on one of their own: a translation save already moves it, and a product read
shows the translations. So a translation save and a product edit refuse each other's stale tag, on
purpose; a non-edit write (a stock move, a delivery's health stamp) refuses neither. The read
answers 404 for an entity that does not exist.

## The hard-delete route {#the-hard-delete-route}

One route may also state a flag in its path rather than as a value. `DELETE /products/:id/hard`
means what `DELETE /products/:id?hardDelete=true` means; the `routeFlag('hardDelete')` middleware
(`@infrastructure/http/middlewares/route-flag`) writes it onto `request.params` so the controller keeps a single
declaration instead of growing a second entry point. Being a param, it does **not** thereby
outrank a query entry that contradicts it: `hardDelete` is declared `anyTrue`, so
`/products/:id/hard?hardDelete=false` hard-deletes because one source said `true` — not because
the path won a ranking.

## The order line's picture {#the-order-lines-picture}

An order line does not participate in any of this: it never stored an image to begin with. It
keeps the catalogue product's id and resolves the picture LIVE, `null` once that product is gone —
so a hard delete can free a product's image without leaving a broken link in someone's order
history. See `orders/services/current.ts`.

## Who reads a product, and who reads the shelf {#reading-the-shelf}

The three product reads declare `[{}, {bearerAuth: []}, {apiKeyAuth: []}, {personalTokenAuth: []}]` (`products/openapi.yaml`): a session is optional, and an API key or a personal token may be the credential. A key or token holding the wider keys sees drafts and stock.

| Attack            | How it works                                                 | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reading the shelf | exact stock counters tell a competitor how fast a line sells | `onHand` and `reserved` go only to `read:StockLevel`, through `GET /inventory/levels/{productId}`; the product answer carries no stock at all. What a shopper may read is how many they can buy: `quantityAvailable` on `GET /products/{id}/availability` and on every cart line, the same number in a checkout refusal (`cart/services/checkout.ts`) and in an admin-created order's (`orders/services/crud.ts`), for every caller — [Cart: line availability](cart.md#line-availability). Who reads a hidden product: `readAll:Product` (`manager`, `warehouse`, `editor`, `admin`); an off-sale product (`purchasable: false`) is public — [Products: product states](products.md#product-states) |

## Conditional writes, facets, fixture and probes {#conditional-writes-facets-fixture-and-probes}

| Fact               | Detail                                                                                                                                                                                                                                                          |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Versioned          | `GET /products/{id}` sends an `ETag`; `PUT`, `PATCH`, `DELETE` and the hard delete take `If-Match`, and a create or a restore answers the tag too (`x-versioned`). A stale tag is a 412; see [Conditional writes](../understand/write-methods-conditional.md)   |
| `/products/facets` | a language-neutral read: one cache entry, not one per language — see [Redis cache keys](../understand/redis-cache-keys.md)                                                                                                                                      |
| Seed fixture       | only the products fixture has an `after` (it waits for `locales`) in `scenarios/waves.ts`; the others are independent                                                                                                                                           |
| Probes             | 422 from a body that breaks two constraints · the same product under `Accept-Language: it` · every optional filter at once · the soft-deleted, the inactive and the off-sale product (`{{seedSoftDeletedProductId}}`, named once in `scenarios/product-ids.ts`) |

## Read next

- [Product states and backorder](./products-states.md) — a deeper page of this module
- [Modules overview](./start.md) — the whole context map
- [`locales`](./locales.md) — the `translations` collection and its own admin door
- [Internationalisation](../understand/i18n.md) — the resolve/fallback mechanism translated content runs on
- [MongoDB & Mongoose](../understand/mongodb-mongoose.md) — what a repository and a model are
- [Strategic DDD](../understand/strategic-ddd.md) — why `conformist` is the label on the `cart → products` arrow, the one this module's pages document
- [Events & Logging](../understand/events-and-logging.md) — the bus `product.deleted` travels on
- [Contract Ownership & Fragmentation](../build/contract-fragmentation.md) — how this module's `openapi.yaml` reaches the root document
