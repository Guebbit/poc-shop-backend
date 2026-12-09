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
    wishlist["wishlist"]

    cart --> products
    delivery --> products
    inventory --> products
    orders --> products
    shop_tasks --> products
    stock_alerts --> products
    wishlist --> products
    products --> shop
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
    class delivery,inventory,shop,shop_tasks,stock_alerts,wishlist supporting;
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
| `display:Product` | `ProductDisplay`    | —       | —            | —          | ✅        | ✅          | —         | ✅       | —           | ✅      | —          | ✅         | Read every product regardless of publish state — what staff need to see a draft. |
| `create:Product`  | `ProductManagement` | —       | —            | —          | ✅        | —           | —         | ✅       | —           | ✅      | —          | ✅         | Add a product to the catalogue.                                                  |
| `update:Product`  | `ProductManagement` | —       | —            | —          | ✅        | —           | —         | ✅       | —           | ✅      | —          | ✅         | Change a product, including its price and its published state.                   |
| `delete:Product`  | `ProductManagement` | —       | —            | —          | ✅        | —           | —         | ✅       | —           | ✅      | —          | ✅         | Remove a product. Separate from update because the blast radius is.              |

✅ held · `own` only the caller’s own rows · ⚡c / ⚡s needs a freshly proved session (critical / sensitive) ·
Credential: ✅ when an API key can be minted with the rule (a tier without an api-keys module mints none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.yaml`, asked of the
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
while the ETag still matches. The one `searchCache` declaration serves both spellings of the list;
the `POST` answers `no-store` whatever it is told. The rule behind this is
[What a cached answer may carry](../understand/api-standards.md#what-a-cached-answer-may-carry).

**A new product has no stock.** `POST /products` takes no `onHand` (a body naming one is refused
`422`): stock is not a product field, and units enter only through `POST /inventory/levels/{productId}/receive`, which
leaves a ledger row and needs `create:StockMovement`. The product form of a caller who holds that key
creates the product and then receives the opening count with an `Idempotency-Key`; if the second
call fails the product stays at zero, a valid state, and the page says to add stock from Inventory.

**An edit says what it changed.** `admin.product.updated` carries `metadata.changes` with `{ from, to }`
for every non-text field an update (PUT or PATCH) actually moved, an absent key meaning unset: `price`,
`taxClass`, `rateType`, `active`, `purchasable`, `allowBackorder`, `weight`, `requiresShipping`,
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

## Configuration

| Variable                     | Default         | Meaning                                                                                                                                                                                                   |
| ---------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_VAT_RATE_DEFAULT`      | required        | The rate charged on a product with no `taxClass` — every product's fallback. Required at boot and range-checked: unset, or outside `[0, 1)`, refuses to start. `0.22` is only the `NODE_ENV=test` default |
| `NODE_VAT_RATE_REDUCED`      | required        | The rate charged on a product whose `taxClass` is `reduced`. Required and range-checked at boot like the default; `0.1` is only the `NODE_ENV=test` default                                               |
| `NODE_FRONTEND_LINK_PRODUCT` | `products/{id}` | Path of a product page under the language, `{id}` replaced by the product's id. The sitemap and the back-in-stock mail both link through it (`productPagePath`)                                           |
| `NODE_LOW_STOCK_THRESHOLD`   | `5`             | Availability at or under which a product counts as running low. Read by `inventory` alone, for its stock board (`inventoryConfig`), not by `products`                                                     |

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

## Moved here from the shared pages

What the shop said in the shared pages that is about this module. Each part names its source page, which now carries the text every tier shares.

### From `understand/security.md`

#### Security properties provided

- **JWT signing (HS256 + secret, key ring)**: prevents token tampering and enforces expiry
  validation; the ring above is what makes rotating the secret not a mass logout.
- **Bearer transport**: token is not auto-attached by browsers; requests must include it explicitly.
- **Refresh cookie flags** (`httpOnly`, `sameSite=lax`, `secure` in production):
    - `httpOnly` blocks JavaScript reads of the refresh token.
    - `sameSite=lax` reduces cross-site cookie sending in common CSRF scenarios.
    - `secure` (production) limits cookie transport to HTTPS.
- **Server-side refresh-token check**: refresh is accepted only if the signed token still has a live `sessions` row, enabling revocation/logout-all behavior.
- **Single-use token entropy**: every value stored in `sessions` or `verificationtokens` — refresh sessions, password reset, email verification, account restore — carries at least 128 bits, from `randomBytes(16)` or a signed JWT. Storage is a plain sha256 digest, never the raw value, so a database dump yields nothing usable. Deliberately **not** bcrypt: there is no low-entropy secret to stretch, and a KDF would tax the refresh path every authenticated client hits on a timer.
- **Single-use tokens are spent atomically**: a token is consumed by one `deleteOne`, never by load-then-`save()`. The operation is idempotent — deleting an already-spent token matches nothing and reports `deletedCount: 0` — and that count is the _only_ thing that distinguishes the winner when the same reset link is followed twice at once. Both callers pass the earlier "does this token exist" read; exactly one sees a non-zero count and proceeds.

#### The rate-limit budgets

**Credential endpoints get their own, much smaller budget.** Applied to `POST /account/login`, the
global generosity is a hundred password guesses a minute from one address. Worse, a shared bucket
means an attacker's guesses and a real user's page views spend the same allowance, so raising the
global limit for legitimate traffic silently raises the guessing rate too. The separate limiter is
mounted per route, so browsing never consumes it and a locked-out guesser can still read the
catalogue.

- The name is the budget's `namespace`, the Namespace column of the table above; `q` is the limit, `w` the window in
  seconds, `r` what is left, `t` seconds to the reset.
- A refusal (`429`) carries the same two headers plus `Retry-After`, the same number as
  `details.retryAfter` (at least one second). The refusing budget is always listed in `RateLimit`
  with `r=0` and `t` equal to `Retry-After`, and named in `details.policy`, even a mailbox budget
  charged by hand that has no `RateLimit-Policy` item. Cooldowns and the 2FA lock send
  `Retry-After` only.
- After a lockout, this account's later windows double (up to 7200 s), so `t` and `Retry-After`
  can exceed `w`. `t` / `Retry-After` is the real wait; `w` is the base window. The doubling is in
  [authentication](../understand/defences/authentication.md).
- We write them ourselves instead of using express-rate-limit's `draft-8` writer: that one always
  adds `pk`, a truncated unsalted hash of the caller's key (an IPv4 address for the global brake).
  `pk` identifies the caller, so no identifier of the caller is sent.
- A public cached read (catalogue, locales, `/config`, sitemaps) may carry another visitor's
  `"global"` numbers if a shared cache stores it. They name no one, but a client must ignore
  `RateLimit` on a response served from a cache (`Age` > 0, draft §7.3).
- The `RateLimit` / `RateLimit-Policy` fields are declared in the contract under
  `components/headers` and exposed to browsers through CORS.

### From `build/demo-profile.md`

`blank` is the third named scenario, beside `shop` and `furnished` (see below) — harness
infrastructure only (the access model, the named accounts, the fallback locale), no catalogue and no
history to drive. It is for a behaviour e2e spec that CREATES what it then asserts on, rather than reading a furnished shop's own rows: `npm
run scenario:apply -- blank` seeds it against a real database exactly like `shop` does, and
`{ "scenario": "blank" }` on `POST /__test/restore` selects it here.

```mermaid
flowchart LR
    Strip["deleting a module<br/>deletes files only"] --> Gone["scenarios/shop.scenario.ts<br/>scenarios/products.ts<br/>scenarios/values/products.ts ..."]
    Gone --> Gen["npm run regenerate"]
    Gen --> Reg["module-fixtures.generated.ts<br/>scenarios.generated.ts<br/>modules.generated.ts<br/>levers.generated.ts"]
    Reg --> Index["scenarios/index.ts<br/>SCENARIOS = shop? + furnished + blank"]
    Index --> Default["DEFAULT_SCENARIO<br/>shop, else furnished, else blank"]
```

#### Row ids are not literals

Products, languages and accounts keep pinned ids — `scenarios/subjects.ts` holds the two
core accounts, and a module's own rows are pinned beside its fixtures
(`scenarios/product-ids.ts`). Orders, payments and shipments do not: they are minted when the flows run. Ask
`GET /__test/scenario` for them by guarantee name, or chain a list request. Each module declares
the names it promises in its own `module.ts` (`AppModule.scenario`), and
`tests/integration/scenarios/shop.test.ts` builds the whole scenario for real and holds the two
lists equal in both directions.

#### What it deliberately is not

- **Not the full stack.** Cache and queue run `disabled`, so invalidation behaviour and the queue-backed email/PDF paths are not exercised. That is the live profile's job — the frontend's `test:e2e:live` against `compose:restart`, which its CI requires on every PR. [The live entry](shop.md#the-live-entry) is how it resets.
- **Not persistent, by default.** A fresh world per process is what makes the default shape a test fixture — the compose stack's database is the other half of that story, in [Which database am I looking at?](../build/run-locally.md#which-database-am-i-looking-at). Pointing `NODE_TEST_MONGO_URI` at a compose Mongo trades that for a shop that survives a restart — the same trade `scenario:apply` against the compose stack makes — at the cost of every instance sharing one `demo` database rather than each owning its own; do not run several this way at once. A deployed backend never mounts `/__test/*`: only the `scenarios/` entries do (`npm run demo`, `npm run e2e:live`). `scenario:apply --describe-to=<file>` writes the same JSON `GET /__test/scenario` serves, for the runs that reset by command.
- **Not a mock.** Nothing here imitates anything: same routes, same validators, same serializers, same visibility rules as production. When a demo-profile answer surprises you, believe it — that is the API.

### From `understand/data-protection.md`

Two attribution pointers are forgotten when the staff account they name is erased, so the register
needs no row for them: `webhooks.ownerUserId` (who configured an integration) and `locales.translatedBy`
(who typed a translation; a note owner's data export may carry a translated title as a courtesy,
never that pointer), plus `purchaseholds.setBy` on the buyer a staff member placed a hold on. The
rows stay and keep working; the audit trail keeps who did what for its own window. An account in its
deletion grace carries `deletedBy: owner` and `purgeAt` on its `users` row, and a restore link in
`verificationtokens`; both go with the account.

### From `understand/email-and-rendering.md`

#### Which transport, and who decides

**Production has `smtp` only.** `log` renders then drops every reset, verification and 2FA email,
and `outbox` keeps them in memory for good: both lie about a real effect, so neither is in `src/`.
Naming one in a deployment is refused at boot like any unknown name — there is nothing to refuse
in particular, they are simply absent.

**The browser inside the hardened container.** Production's `app` runs on a read-only filesystem with a
256 MB `noexec` tmpfs at `/tmp`, and Chromium needs three things from that shape. Two are set in
`launchOptions` (`browser/services/pdf.ts`): a writable `HOME` (its crash handler aborts the launch without one, so
HOME points at a directory made for that render and deleted after it, so crash data never outlives
the render or reaches another), and `--disable-dev-shm-usage` (shared memory lands in `/tmp` instead
of a 64 MB `/dev/shm`). The third is Puppeteer's own default: a profile directory under `/tmp`. Measured with two concurrent renders:
about 9 MB of `/tmp`, nothing in `/dev/shm`. `compose.production.yaml` gives `app` `mem_limit: 1g`
(measured, with a 600 MB Node heap beside the renders: no OOM kill), `memswap_limit` equal to it and
`pids_limit: 256`. podman-compose 1.6.0 ignores `memswap_limit` (fix merged upstream, PR #1574,
unreleased): under podman-compose the container may still swap.

### From `understand/authorization.md`

#### Who can do what, per module

| Module                                  | Module                                      | Module                                                   |
| --------------------------------------- | ------------------------------------------- | -------------------------------------------------------- |
| [products](products.md#who-can-do-what) | [cart](cart.md#who-can-do-what)             | [orders](orders.md#who-can-do-what)                      |
| [payments](payments.md#who-can-do-what) | [inventory](inventory.md#who-can-do-what)   | [delivery](delivery.md#who-can-do-what)                  |
| [returns](returns.md#who-can-do-what)   | [tasks](tasks.md#who-can-do-what)           | [locales](locales.md#who-can-do-what) (and translations) |
| [users](users.md#who-can-do-what)       | [access](access.md#who-can-do-what)         | [audit-logs](audit-logs.md#who-can-do-what)              |
| [webhooks](webhooks.md#who-can-do-what) | [api-keys](api-keys.md#who-can-do-what)     | [observability](observability.md#who-can-do-what)        |
| [stats](stats.md#who-can-do-what)       | [the role matrix](../use-the-shop/start.md) |                                                          |

### From `understand/idempotency.md`

#### The product create is multipart

`POST /products` takes its key after `upload.image()`, because multipart fields exist only once
multer has parsed them. Three limits come with that:

- The image is not in the fingerprint (`fingerprintOf` hashes the method, the path and
  `request.body`): the same key with a different image replays the first product.
- `translations` arrive as one JSON string in a multipart body. A byte-identical retry matches; a
  client that re-serialises it gets the mismatch refusal (422).
- A replayed 201 leaves its upload behind: `releaseUnclaimedUpload` cleans only on a 4xx or 5xx. The
  orphan sweep (files older than an hour) and the quarantine reaper (24 hours) remove it. The SKU
  index stays the secondary key.

### From `understand/write-methods-post.md`

A successful write answers the resource exactly as a GET by the same caller reads it (AIP-133/134/164):
the same language, the same `translations` and stock counters for the same grants. `POST /products`,
`PUT` and `PATCH /products/{id}` and `POST /products/{id}/restore` are the example.

### From `understand/write-methods.md`

#### The three verbs in one table

|        | POST                                | PUT              | PATCH            |
| ------ | ----------------------------------- | ---------------- | ---------------- |
| Target | `/products` · `/orders/{id}/cancel` | `/products/{id}` | `/products/{id}` |

**A keyed map is part of the representation.** A product's `translations` on a PUT is the whole
set of the OTHER languages: a stored locale it leaves out is deleted (`{}` deletes them all), the
default language is never a key (it is the top-level `title`/`description`), and a locale it states
is stated whole (its omitted `description` is cleared).

#### Conditional writes: ETag and If-Match

Two admins open the same product. Both save. Without a check, the second save silently overwrites
the first — the _lost update_. A versioned resource lets the client say "only if it is still the
version I read" (RFC 9110 §13.1.1); the server refuses with **412** when it is not.

#### How it is kept true

| Guard                                          | Catches                                                                                                                                                                 |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tests/contract/etag-on-every-answer.test.ts`  | a create, a restore or an action whose tag its own `If-Match` refuses, a tag on a write with no resource, a replay that lost the tag                                    |
| `tests/integration/conditional-writes.test.ts` | a stale `If-Match` that still wrote, two editors on one tag both winning, a translations-only or role-only edit that left the tag alone, a non-edit write that moved it |

### From `understand/write-methods-conditional.md`

#### Conditional writes: ETag and If-Match

Two admins open the same product. Both save. Without a check, the second save silently overwrites
the first — the _lost update_. A versioned resource lets the client say "only if it is still the
version I read" (RFC 9110 §13.1.1); the server refuses with **412** when it is not.

```mermaid
sequenceDiagram
    participant A as Editor A
    participant B as Editor B
    participant S as API
    A->>S: GET /products/1
    S-->>A: 200 + ETag "4.k3f9…"
    B->>S: GET /products/1
    S-->>B: 200 + ETag "4.k3f9…"
    A->>S: PATCH /products/1<br/>If-Match: "4.k3f9…"
    S-->>A: 200 + ETag "5.q81x…"
    B->>S: PATCH /products/1<br/>If-Match: "4.k3f9…"
    S-->>B: 412 PRECONDITION_FAILED — nothing written
    B->>S: GET /products/1 (re-read, reapply, resend)
```

The translations of an entity are fenced on the OWNER's counter (the product's or the note's
`editRevision`), not on one of their own: a translation save already moves it, and a product read
shows the translations. So a translation save and a product edit refuse each other's stale tag, on
purpose; a non-edit write (a stock move, a delivery's health stamp) refuses neither. The read
answers 404 for an entity that does not exist.

#### What the tag is

- **`ETag: "<editRevision>.<digest>"`** — strong, quoted, opaque to the client: compare it, never
  parse it. Two parts, one for each job:
    - **The edit part** (`editRevision`): an integer stored on the row (never in the representation)
      that every edit moves by one, in the same atomic update as the edit itself (`$inc`). A write's
      `If-Match` compares only this.
    - **The digest**: a short sha256 of the exact body sent, so the whole tag changes whenever the
      bytes do (price, language, the caller's `actions`, a translation save) and a read can safely
      answer `304` on a match. A write never compares it, so a non-edit write never refuses an
      editor's open form. This is the one
      registered difference from RFC 9110 §13.1.1, `if-match-edit-version`
      (`docs/understand/api-standards.md`); FHIR's version-only `If-Match` is the same kind of choice.
    - A Redis copy stores the tag and replays it, so a hit and a miss send the same one.
- **Why a counter, and not `updatedAt` or Mongoose's `__v`.** A strong validator must change
  whenever the representation does (RFC 9110 §8.8.1). Two edits in one millisecond share an
  `updatedAt` (and the PHP twin's timestamps have whole seconds); `__v` moves only when an _array_
  changes. A counter incremented by the database cannot repeat: two writers who both read 4 do not
  both write 5, even with no `If-Match` at all.
- **One rule says what moves it: the counter moves wherever `updatedAt` moves.** Mongoose's
  `timestamps` stamps `updatedAt` on every `save()` and query update that is an edit, and the
  plugin (`persistence/revision-plugin.ts`) adds the `$inc` beside that stamp — through `save()`,
  `updateOne`, `updateMany` and `findOneAndUpdate`, pipeline updates included. A write that is NOT
  an editor's edit passes `timestamps: false` and so never touches either: the stock mirror, the
  image digest, a session token, a password change, the reaper's warning, and another module's
  report on an order (a refund or return word, the stamp that money landed, a shipment's
  fulfillment summary, a guarantee extension). A status move stays an edit, a full shipment
  included. An admin's form is never invalidated by a customer logging in.
- **Where the counter lives.** It is the schema's Mongoose version key (`editRevision`, replacing
  `__v` on every versioned schema). It is not called `revision` because `locales` owns a wire
  field of that name with another meaning. It is stripped from every response and carried beside
  the shaped object (`carryVersion`) so a presenter can reshape a row without losing its tag.
- **An edit that changes nothing on the row still moves it, by stamping `updatedAt` by hand.**
    - A product edited only through its `translations` writes rows outside the product document
      (`TranslatableTarget.markEdited`, also for `PUT`/`PATCH /locales/translations/product/{id}`,
      whichever locale it names).
    - A user edited only through its `role` changes the membership, not the user document
      (`markModified('updatedAt')`): two admins on one tag cannot both change the role.
- **The orders anonymisation sweep is an edit.** It stamps `updatedAt`, so the counter moves and
  an edit form opened before it cannot put the scrubbed email back.
- **One private Mongoose touch.** `save()` has no public door for "increment, but add no version
  filter" (`Document#increment()` does both, which would turn every unconditional save into a
  failure when the row moved), so the plugin sets Mongoose's own `VERSION_INC` bit. A Mongoose
  upgrade that moves it fails `tests/integration/persistence/revision.test.ts` loudly.

#### What the server does with `If-Match`

- **The check and the write are one atomic step for `PUT`/`PATCH`/`DELETE`, hard or soft.** The version the
  service loaded is compared with the header, and the same version becomes part of the update's
  filter (Mongoose `$where`, on `editRevision`) — two editors holding the same tag cannot both win. A hard `DELETE`
  is fenced the same way: Mongoose 9 applies `$where` to a document delete, and a delete that
  removed nothing is a 412.
- **It lives in the repository, not in each module.** `createUpdateController` and
  `createDeleteController` open the precondition for the request; `repository.save` and
  `repository.deleteOne` meet it. A module's service never sees a header.
- **The body is validated first.** A 422 for a body the schema refuses wins over a 412.
- **The whole tag validates reads; the edit part validates writes.** A versioned item read
  (`products`, `users`, `orders`, `notes`) answers `If-None-Match` with `304` when the whole tag
  matches, on a Redis miss and a hit alike. The digest moves with price, language and the caller's `actions`, so a
  `304` is never stale; the edit part is the only thing a write checks.
- **The cached reads are a separate case.** Two families answer `If-None-Match` with `304` on no
  change, through Express's own ETag check: the `privateNoCache` reads (`orders`, `users`,
  `tasks`, `payments`, `returns`, `stats`, `notes`: a private copy the browser revalidates) and every
  `setCache` read (`locales`, `products` `/facets` and `/:id`: the shared copy, revalidated once
  `max-age` runs out or at once under `browserRevalidate`). Each such `GET` carries
  `x-cache` in its fragment, and the bundler declares the answer (the shared `NotModified`: no
  body, an `ETag` header) on every operation that does, so no fragment repeats it.
  `tests/cross-cutting/cache-policy-declared.test.ts` walks the mounted routers and holds them
  equal to the `x-cache` operations, both ways.
  The sitemap streams its XML and carries no `ETag`, so it is not one of them.
- **`no-store` reads get no declared `304`**: a compliant cache never revalidates them. A client that
  sends `If-None-Match` anyway is still answered per RFC 9110 §13.1.2, undeclared.
- **Browsers** may send `If-Match` and read `ETag` cross-origin: both are in the CORS allow and
  expose lists.

### From `understand/security-decisions.md`

#### Why search text is escaped before it reaches `$regex`

`$regex` with unescaped input is a remote denial of service, not a correctness nit. MongoDB
evaluates the pattern **server-side against every candidate document**, and a catastrophic
backtracking pattern costs seconds of CPU per document from a handful of characters — `(a+)+$`
against a 31-character subject takes ~45s in one engine. `POST /products/search` and
`GET /products?text=` are public, so that is an unauthenticated request pinning a core.

It is also simply what a search box means. Unescaped, `.` matches every character, `^` anchors, and
a lone `(` is a syntax error the driver raises as a 500 — so a user searching for `1.5` or
`50% (off)` gets wrong results or an error rather than the products they wanted.

#### One environment switch

A staging server therefore cannot seed demo data. That is intended: a
switch that must differ gets its own explicit variable, never a relaxed `NODE_ENV`. Standards:
[OWASP secure by default](https://devguide.owasp.org/en/04-design/02-web-app-checklist/01-secure-by-default/),
[Node.js: run with `NODE_ENV=production`](https://nodejs.org/en/learn/getting-started/nodejs-the-difference-between-development-and-production),
[Twelve-Factor config](https://12factor.net/config).

### From `understand/analytics.md`

#### Where a name lives

With the code that emits it: `src/modules/<name>/analytics.ts`, one module, one owner.
The paired frontend names its own browser events (`products_searched`; a fork adds its own) in its
`boilerplate-vue-frontend/docs/operate/umami.md`, and a name here must not reuse one. Nothing checks this across
repositories. `tests/cross-cutting/analytics-events.test.ts` sweeps the module folders and fails
when two of them claim one name or one value.

#### One namespace, two repositories

**The frontend sends browsing events only.** Its pageviews, including SPA route changes, are written
by the Umami tag itself, and a product view is that pageview. A search is sent by the page, straight
to Umami, after consent. Everything with an API request behind it that is a business fact is emitted
here, from the handler that decided it: where it cannot be blocked by an extension, lost with the
tab, or forged from a console. So every custom name has exactly one sender, and no fact can be
counted twice.

### From `build/asyncapi-workflow.md`

#### Naming convention

Channels use dot-separated topic-style naming (for example `observability.metrics.updated`). These names are used as event identifiers at runtime (SSE event names, queue names). Names are US English (`canceled`, `catalog`, `fulfillment`): `npm run lint:asyncapi:names` refuses the British forms in channels, messages, operations, schemas, properties and enum values.

### From `understand/defences/authorization.md`

#### A rule is not a licence over everyone

| Attack                                  | How it works                                                                                                                         | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Peer or lower role acts on a higher one | support edits, bans or erases the administrator; a moderator demotes them                                                            | A staff account is protected by ONE rule, not a rank: an account that holds a staff role is changed only by a holder of `assign:Role`, else `403 ROLE_MANAGEMENT_REQUIRED` — `access/services/protection.ts#canChangeAccount`, [the rule](shop.md#protecting-people)                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| A write scoped by the read scope        | warehouse can read every order, so it can cancel every order                                                                         | A write is scoped by its OWN action: the buyer's cancel and pay are owner-scoped, an operator's door needs the key — `orders/services/scope.ts`, `payments/services/scope.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Handling one's own money                | a customer promoted to staff, or an administrator who ordered for themselves, records the cash, refunds or receives the return alone | Trusted and recorded, not refused: the audit row of a payment recorded by hand, of a refund (its request too, written when the record opens) and of a cancel, an approval or a receipt carries `ownOrder: true` when the caller is the buyer — `orders/domain/own-order.ts#ownOrderFlag`, [the rule](orders.md#your-own-money)                                                                                                                                                                                                                                                                                                                                                                       |
| Reading the shelf                       | exact stock counters tell a competitor how fast a line sells                                                                         | `onHand` and `reserved` go only to `read:StockLevel`, through `GET /inventory/levels/{productId}`; the product answer carries no stock at all. What a shopper may read is how many they can buy: `quantityAvailable` on `GET /products/{id}/availability` and on every cart line, the same number in a checkout refusal (`cart/services/checkout.ts`) and in an admin-created order's (`orders/services/crud.ts`), for every caller — [Cart: line availability](cart.md#line-availability). Who reads a hidden product: `display:Product` (`manager`, `warehouse`, `editor`, `admin`); an off-sale product (`purchasable: false`) is public — [Products: product states](products.md#product-states) |
| Export by an unproven address           | sign up with a victim's address, export, read the messages they sent                                                                 | Email-matched sections join an export only once the address is verified — `tasks/module.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

### From `understand/domain-layer-folder.md`

#### The shape: verdict, not rejection

```ts
// domain/rules.ts — knows nothing of 422, 404 or i18n
export const checkOrderLines = (lines) =>
    lines.length === 0
        ? { ok: false, reason: 'no-lines' }
        : lines.some(hasNoProduct)
          ? { ok: false, reason: 'product-missing' }
          : { ok: true };
```

```ts
// service.ts — owns the translation into an answer
if (!verdict.ok)
    return verdict.reason === 'no-lines'
        ? generateReject(422, [t('generic.error-missing-data')])
        : generateReject(404, [t('products.not-found')]);
```

### From `understand/redis-cache-keys.md`

#### The key is what the request asked for, not how it was written

```ts
const cacheProductsSearch = searchCache(
    'products',
    searchProductsKeyParameters,
    cacheScopeKey,
    undefined,
    {
        keyValues: searchProductsKeyValues,
        orderedKeyParameters: searchProductsOrderedParameters
    }
);

router.post('/search', previewDraftLanguage, cacheProductsSearch, getProducts);
router.get('/', previewDraftLanguage, cacheProductsSearch, getProducts);
```

`keyParameters` is required rather than optional, because it decides which requests share a cached
response — a parameter the controller reads but the key omits would serve one search's results
for another, and that is a correctness bug rather than a missed optimisation. Most routes declare
`[]`: a path-only route has no query parameter that changes anything. The one cached search
controller, `products`', exports its own as `Object.keys(schema.shape)`, derived from the very
schema it validates against, so the list cannot drift from what the controller actually reads.

- A cached POST (`POST /x/search`, keyed the same as its GET twin) is a SERVER-side arrangement
  only — the wire always says `no-store`, since a shared cache holding a POST response could
  answer a later POST from it, including a real write on some other route.
- A GET whose module owns the answer and stores it itself (the availability reads, see
  [inventory](inventory.md#the-availability-reads)) mounts `publicNoCache`: `public,
no-cache` and `Vary: Authorization`, and no Redis entry from this middleware. Its `x-cache` is
  `revalidate`.
- A cacheable GET gets `max-age`/`stale-*` (a shared cache in front of this server is what absorbs
  a guest-scope stampede), or `no-cache` when the route asked for `browserRevalidate` instead. The
  product reads (`GET /products/:id`, `GET /products`) do: staff edits clear Redis but cannot reach a
  copy in someone's browser, so the browser re-checks and gets a 304 while nothing changed.
- `browserRevalidate` is read on a GET only. A POST answers `no-store` whatever it says, so a route
  with a cached POST twin (`searchCache`) declares it once for both spellings.
- `cacheScope === undefined` — this caller sees more than the shared answer, per
  [the scope-key rule above](../understand/redis-cache.md#no-caching-depends-on-who-is-asking) — answers `private, no-cache`
  regardless of `browserRevalidate`: `serveOrArm` is about to bypass Redis for this same request,
  and a shared/browser cache must not store this ONE caller's wider answer as if it were generic.
- A response that already carries a `Set-Cookie` (the dead-session clear `getAuth` writes in cookie
  mode) is answered `private, no-cache` and skips Redis too: RFC 9111 §7.3 lets a shared cache store
  and replay a cookie, which would log everyone out. Only a cookie set before `setCache` is seen.

### From `build/run-locally.md`

| Local                                           | Production                                      |
| ----------------------------------------------- | ----------------------------------------------- |
| `db:bootstrap` — indexes **plus** the demo data | `deploy:setup` — indexes plus an empty site row |
| Demo accounts with published passwords          | No seeded accounts at all                       |
| Wiped and rebuilt freely                        | Real rows; `scenario:apply` is refused          |

### From `understand/mongodb-mongoose.md`

| File                              | Holds                                                                                                                                                                                                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/<name>/factories.ts` | The **builder** — `makeProduct(overrides)`. States only what the schema requires; anything carrying a `default:` is deliberately left out, so a row records what the model really does. Shared with that module's tests, which is what a factory is for |
| `scenarios/<name>.ts`             | The **records** — the demo catalogue, the two accounts, the order book. Built from the factory, but living outside `src/` entirely: `scenarios/index.ts` tables it by name, and `scenarios/apply.ts` walks that table                                   |

The client collection (`npm run contracts:bundle -- bruno`) still need
values that reference REAL rows, but only ids and credentials:
`scripts/contracts/client-collections-bundle.ts` reads those from `scenarios/subjects.ts` rather
than importing a module's fixtures directly, which would reintroduce the same `@api/` import cycle
`scripts/contracts/openapi-bundle.ts` had to stop triggering (see
[Contract Ownership & Fragmentation](../build/contract-fragmentation.md)). A generated example carries no realistic title, price
or description — `npm run demo` plus the API is how you see the whole shop.

### From `understand/events-and-logging.md`

#### The domain event bus, and what it is not

`src/kernel/events.ts` is an in-process bus, and it exists for exactly one job: letting two modules
whose relationship is genuinely mutual talk without importing each other. Deleting a product has to
empty it out of every cart, while the cart needs the catalogue to price a line. As imports that is a
cycle; as an event it is `products` emitting and `cart` listening, and the dependency arrow points
one way only.

#### Read next

- [Winston & Audit Logs](../operate/winston.md)
- [Observability Stack Reference](../operate/observability-reference.md) — the infrastructure the signals land in
- [Observability Endpoints](../reference/observability.md)
- [Product Analytics](../understand/analytics.md)
- [Prometheus](../operate/prometheus.md)
- [RabbitMQ](../understand/rabbitmq.md)

### From `build/contract-fragmentation-other-bundles.md`

Each channel also carries `x-read-rule`: `public`, or the declared tenant rule (no conditions) a subscriber
must hold to receive that event. `webhooks/services/catalog.ts` reads it at boot and refuses a channel
without a usable one; the bundler passes it through untouched into `asyncapi.public.yaml`
([who may subscribe to what](webhooks.md#who-may-subscribe-to-what)).

#### The client collections — generated, because a restatement is a copy {#the-client-collections-generated}

- **shapes come from `openapi.yaml`** — every operation, its auth, its request body, one example per
  declared response;
- **values come from `scenarios/subjects.ts` and `scenarios/values/<module>.ts`** — the first
  holds the credentials, each of the others the example ids its module knows, so `GET
/products/{id}` asks for a product the database actually holds and `POST /account/login` sends
  credentials that work. A deleted module's file leaves with it; the bundler scans the folder.
  That is the difference between a collection you can click and one you have to fix first. Only
  ids and credentials, though: those files cannot import a module's own fixtures without
  pulling in the `@api/` client the bundler is still building (see below), so a body field this
  file cannot name — a title, a price, a description — falls to a type- and format-shaped default;
- **ownership comes from the module contracts** — a path in `src/modules/orders/openapi.yaml`
  is the orders module's, so the mapping is recorded once and a path that moves between modules
  moves in the collection with it;
- **identifiers are hashed from method and path**, not generated fresh, so regenerating rewrites
  only what actually changed rather than re-forking all three files.

| Module     | Probes                                                                                                                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `products` | 422 from a body that breaks two constraints · the same product under `Accept-Language: it` · every optional filter at once · the soft-deleted product · the inactive one · the off-sale one |
| `cart`     | checkout with an empty cart · adding a product that does not exist · a quantity the schema forbids                                                                                          |
| `orders`   | the owner asking for their own soft-deleted order                                                                                                                                           |
| `wishlist` | saving a product the storefront will not show · moving or unsaving one that was never saved · an id no ObjectId can be built from                                                           |

A probe refers to seed records as `{{seedSoftDeletedProductId}}` rather than pasting an id — the
tokens are filled in `scripts/contracts/client-collections-bundle.ts` from the seed ids (the soft-deleted product is _named_ once, in `scenarios/product-ids.ts`), so
a fixture that stops being soft-deleted takes its probe with it instead of leaving one that quietly
tests nothing. An unknown token fails the generator with the list of known ones.

### From `understand/modules-graph.md`

Every solid arrow is also one of four **kinds** — `conformist`, `customer-supplier`,
`published-language` or `shared-kernel` — though nothing on the map labels which; naming the kind
is what turns "who touches `products`?" into "what does changing `products` cost?" — see
[Strategic DDD](../understand/strategic-ddd.md) for what each one means and how to tell them apart by hand.

That pairing is the answer to mutual need. Deleting a product must empty it from every cart, while
the cart needs the catalogue to price a line. As imports that is a cycle; as one import plus one
event it is a straight edge:

### From `build/openapi-workflow.md`

#### Generated output (`api.generated/`)

```typescript
import type { CreateProductRequest, Product } from '@types';
```

`ById` is the resource's own id; `By<Other>Id` is addressed by another resource's id (today only
the cart line, addressed by its product: `updateCartItemByProductId`).

`apiKeyAuth` is written by hand on each operation a key can use, and `tests/cross-cutting/api-key-security.test.ts` derives the list from the mounted guards: an operation names it exactly when its route mounts `isAuthOrCredential` and its permission has no `stepUp` (a key can never re-authenticate). A route that gains or loses the guard fails the test until the spec follows. The three optional product reads mount no guard, so the test lists them by hand.

### From `understand/redis-cache.md`

`products` and `locales`, by contrast, answer the SAME thing to every caller with the same READ
SCOPE — the published catalogue, the active locale manifest — so those stay cached, but never
keyed per caller. Every route that still mounts `setCache`/`searchCache` supplies a `scopeKey`
(`CacheOptions.scopeKey`, `infrastructure/http/middlewares/cache.ts`) — a `(request) => boolean`
predicate, checked per request:

Why not trust `scopeKey`: a custom role or an API key can hold `display:Locale` without
`display:Product`, which reads the anonymous catalogue scope and so shares the visitors' entry.

#### Refresh-ahead: no stampede when a hot key goes stale

A popular key expiring is a cache **stampede**: every request being served from it misses at the
same instant, and all of them run the same expensive query. `scopeKey` answers `true` for
every cacheable caller (see [No caching depends on who is asking](orders.md#no-caching-depends-on-who-is-asking)),
so the crowd behind one entry is exactly that — every visitor to `GET /products` who reads the

#### Memory is capped, and the cap evicts

Redis' own default is `maxmemory 0` — unlimited — which is the wrong default for a cache: entry
count here follows traffic rather than data size, since `GET /products` is public and its answers
live for an hour. Left uncapped, Redis grows until the host or the container limit stops it.

#### Writes that bypass the API

Nothing does it for writes that never reach Express — `npm run scenario:apply`, a one-off `scripts/ops/` script, a
`mongosh` session, a GUI. Those change Mongo while Redis keeps serving the answer it computed
beforehand, which is how a freshly-seeded database can still render as an empty product list.

- **The cache instance, not the limits one.** Pub/sub stores no keys, so `allkeys-lru` never evicts a
  message; the limits instance exists to hold counters nothing else may share its memory with.
- **Same prefix.** Channels are named `<NODE_REDIS_CACHE_PREFIX>:<name>`, so staging and production on one
  Redis do not hear each other.
- **Two connections per process.** A client in subscriber mode can run no other command, so publishing has
  its own. The subscriber opens with the first stream, not at boot.
- **Fails open.** No Redis, or an unreachable one, drops the message and keeps the caller working. The
  subscriber is not reconnected on a timer: the next stream that opens reopens it, and a lost one tells its
  owner once.
- **`NODE_REDIS_CACHE_ENABLED=0` does not switch it off.** That flag exists to debug a stale cache.

### From `understand/tools-explained-core.md`

#### MongoDB

**Problem it solves.** Relational databases require you to define a rigid schema upfront and perform joins to reassemble related data. Document databases let you store a product with all its variants, prices, and images in one document — reads are fast because nothing needs joining, and the schema can evolve document by document.

#### Redis

**In this repo.** Optional server-side response cache for public GET endpoints (products, locales). A route whose answer depends on who is asking is never cached server-side; entries are tagged by domain and a write invalidates its tags. All worker processes share one keyspace, so no broadcast is needed. A second, non-evicting Redis holds the rate-limit counters. When Redis is unavailable the API continues without caching.

### From `understand/modules-tiers.md`

| File                | Why it cannot be infrastructure                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------------------- |
| `authentication.ts` | the socket `account` plugs into, so guards need no module import                                         |
| `access/tenant.ts`  | the one site's pinned `_id`, needed by `permissions.ts` before `@modules/access` can be imported         |
| `translation.ts`    | the hook `modules/locales` answers, so a decorator can resolve content without importing `src/modules/*` |

### From `build/contract-fragmentation.md`

Tags are free: an operation may carry several, and a tag need not belong to one module. What a tag
is listed under in the API docs comes from `x-family` on the module's own `tags:` entry: the bundler
generates `x-tagGroups` from it (`Core`, `Catalogue`, `Buying`, `After the sale`, `Running the
shop`). The module that declares a tag first decides its family, so a borrowed tag lands in one
group only; a tag with no `x-family` falls back to its module's `tier:` tag in `module.yaml` (`tier:core` is
`Core`, `tier:shop` is `Shop`).

#### Declaring a cached read: `x-cache`

```yaml
/products/facets:
    get:
        x-cache: 'max-age: 3600' # or `private-no-cache`, `revalidate`, `no-store`
```

#### Read next

- [Contract fragmentation: the products example and current state](../build/contract-fragmentation-state.md)
- [Contract fragmentation: the other five bundles](../build/contract-fragmentation-other-bundles.md)

### From `understand/defences/automation-and-abuse.md`

#### Automation and abuse

Legitimate features at machine scale. Nothing is broken: signup works, the contact form works, the
catalogue is public because it is meant to be. The flaw is that a feature designed for one person
doing it once is available to one script doing it a million times.

### From `understand/defences/denial-of-service.md`

#### Expensive work from a cheap request

| Attack              | How it works                                       | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Event-loop blocking | synchronous CPU work or sync I/O in a request path | The one genuinely CPU-bound operation — PDF rendering — is awaited in the request, in Chromium, a separate process; it is bounded: a fixed number of renders at once and a queue behind them that refuses (`503` and `Retry-After`) when full, a deadline per render (30 s), the `app` container's own ceilings on memory, processes and `/tmp` (`compose.production.yaml`), and a stored copy for 30 days so a repeat download renders nothing — `src/modules/browser/services/pdf.ts`, `src/modules/invoicing/providers/document-store.ts`. See [Scaling](../understand/scaling.md). |

### From `understand/i18n.md`

#### Tier 3: user-authored content

- **Which languages exist, and which are `active`** — the same `locales` collection tier 2's
  override rows key off, read through `localeRepository`, not a second list.
- **The fallback locale** — `getFallbackLocale()` (`NODE_FALLBACK_LOCALE`, defaulting to `en`,
  `src/infrastructure/i18n/catalog.ts`), the same constant tier 1 falls back to on a missing key.
  The entity's own text IS the fallback language, its source: it has no translation row, and there is
  no separate `sourceLocale` field. Changing `NODE_FALLBACK_LOCALE` relabels that text as the new
  language and ignores the old rows in it (no swap script). A sort by title uses that language only.

Both walk the locale chain. A note owner's data export also calls `resolveTranslations`, directly and
with one tag per call, so each answer is that language's own row and nothing falls back (see
[Notes: personal data](notes.md#personal-data)).

#### Read next

- [`locales`](locales.md#the-translations-collection) — the collection tier 3 stores rows in
- [`products`](products.md#translated-content) — a translatable entity
- [Request Flow](../understand/request-flow.md) — where locale negotiation sits in the middleware stack
- [Email & PDF Rendering](../understand/email-and-rendering.md) — why a queued email carries its own locale
- [Modules](../understand/modules.md) — how a module registers its `locales/` directory

### From `build/fuzz-testing.md`

#### `allOf` is folded, not flattened

The contract wraps a shared schema in `allOf: [$ref]` wherever a field needs a sibling keyword
(`default`), because the generator needs the wrapper. `resolveSchema()` folds the parts and the
siblings into one node: keywords merge, `properties` union, `required` unions, the node's own
siblings win. A nullable `$ref` is `oneOf: [{ $ref }, { type: 'null' }]` (OpenAPI 3.1), which
`resolveSchema()` folds into the referenced node with `'null'` added to its `type`. An earlier
version rebuilt every `allOf` as an empty object, so a nullable string like `locale` was drawn as `{}` and the operation was refused at the edge on every
run, 11 of them (the `PUT`/`PATCH` of `/account`, `/users/{id}`, `/products/{id}`, translations,
`POST /products`, `POST /cart/checkout`, `POST /orders/{id}/override-status`). Green, and testing
the validator. `tests/unit/support/spec-walk.test.ts` pins the fold.

#### Commands

| Command                                   | Effect                                 |
| ----------------------------------------- | -------------------------------------- |
| `npx jest tests/fuzz -t 'POST /products'` | Fuzz one operation while working on it |

### From `understand/tenancy.md`

#### 7 · The glossary of the two "tenants"

1. **`roles.tenantId` / `memberships.tenantId` / `webhooks.tenant` / `apikeys.tenant`** — the
   organisation this whole page is about.
2. **The industry sense** — a customer of a SaaS product, the sense every section above uses.

The translation keyspace (`demo-be`, `demo-fe`, `mobile`) is not a tenant at all: it is an `app`,
enumerated in `src/modules/locales/apps.ts` and published at `GET /locales/apps`. Nothing to do
with an organisation.

### From `understand/request-input.md`

#### Request Input

- **Operation aliases** — the contract practice. One canonical operation, plus alternate forms of
  it: `POST /products/search {"text":"x"}` beside `GET /products?text=x`, or `DELETE /products/{id}/hard`
  beside `DELETE /products/{id}?hardDelete=true`. An alias carries `x-alias-of: <canonical
operationId>` in its module's `openapi.yaml`.
- **Multi-source input binding** — the mechanism behind them. One entry point, `readInput`, reads
  a value from the route params, the query string or the body, in a fixed precedence order. One
  controller then serves every alias of an operation without duplicating the handler, which is
  what keeps long filter sets out of URLs.

#### The table

| Surface  | Sources (highest first) | Used by                                                                                                          |
| -------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `search` | body (POST only), query | the endpoints with a `POST …/search` sibling (`notes`, `orders`, `payments`, `tasks`, `products`, `users`)       |
| `create` | body                    | `createProduct`, `createUser`, and the PUT/PATCH factory's body, `updateProduct` included (its id is read apart) |

#### Declaring it

One route may also state a flag in its path rather than as a value. `DELETE /products/:id/hard`
means what `DELETE /products/:id?hardDelete=true` means; the `routeFlag('hardDelete')` middleware
(`@infrastructure/http/middlewares/route-flag`) writes it onto `request.params` so the controller keeps a single
declaration instead of growing a second entry point. Being a param, it does **not** thereby
outrank a query entry that contradicts it: `hardDelete` is declared `anyTrue`, so
`/products/:id/hard?hardDelete=false` hard-deletes because one source said `true` — not because
the path won a ranking.

#### What is deliberately not done yet

It is not done, and the order matters. Four things stand in the way, none fatal: one controller
can serve several operations with different declared bodies, so a generated per-operation declaration would have to be wired per route rather
than per controller; `booleans`/`stringArrays` derive from the `multipart` schema variant, not the
JSON one; `GET /products` and `POST /products/search` are two operations deliberately sharing one
controller, so their declarations would need unioning; and orval generates clients and schemas,
not server-side input declarations, so this would be new machinery to own.

The comparison is per **controller**, against the union of every route it serves, and that is the
concession the first obstacle above forces. `getProducts` serves `GET /products` (query) and
`POST /products/search` (body) from one `surface: 'search'`; asserting that declaration
against either route alone would report the other's source as undeclared. What survives the union
is the real defect — a controller reading a source **no** route it serves declares, which is the
shape of all five closed discrepancies below. Splitting the declaration per operation is what
would let it tighten to per-route, and is the remaining work.

### From `understand/defences/injection.md`

#### Into a path or a model

| Attack                             | How it works                                                                     | This boilerplate                                                                                                                                                                                                                                                                                  |
| ---------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mass assignment / autobinding      | a request body bound straight to a model; `role`, `price`, `ownerId` overwritten | Two layers. Every body schema is `.strict()` (`orval.config.ts#override.zod.strict.body`), so an unknown key answers 422 instead of being silently stripped — and even a declared-but-unwanted key has no assignment to reach, because `users/services/update.ts#update` assigns field by field.  |
| Mass assignment — privilege fields | `role=admin` in a profile update                                                 | the request schema of `PUT /account`, parsed at the edge in `update-account.ts`, is strict and scoped to named fields; `role`, `active` and `password` are not among them, so a user cannot promote themselves — refused with 422, not silently ignored — `account/controllers/update-account.ts` |

### From `build/load-testing.md`

[autocannon](https://github.com/mcollina/autocannon) is a lighter alternative for a quick check of
one URL when you do not want a container: `npx autocannon -c 20 -d 30 -l http://localhost:3000/products`.
This repo does not depend on it.

`bench hit` takes the path as its second argument, `/products` by default. It uses 20 virtual users for
30 seconds unless `VUS` and `DURATION` say otherwise, and reads `NODE_PORT`, defaulting to 3000.
k6 prints its summary at the end: request rate, the latency percentiles and the failed-request rate.

#### What `bench` measures on `/products`

`bench` hits `GET /products`, which goes through `cacheProductsSearch` (`searchCache('products', …)`
in `src/modules/products/routes.ts`). After the first request nearly every response is a Redis hit, so it
measures the cache and the HTTP stack. Watch `Cache-Status: api-redis; hit` and expect low, flat latency.
To see database time inside a trace, run it with the cache off, or aim it at a path the cache does
not cover.

### From `understand/tools-explained.md`

#### PostHog (product analytics)

**What it is.** PostHog is an open-source product analytics platform. It captures user and business events (signups, page views, purchases) and lets you analyse funnels, retention, and feature adoption through a web UI. It can be self-hosted or used as a cloud service.

**Problem it solves.** Infrastructure metrics (Prometheus) tell you the API is healthy but not whether users are actually completing signups or dropping off at checkout. Product analytics answer the "are users doing what we expect?" question from a product/business perspective rather than an infrastructure one.

### From `build/docker-and-podman-reference.md`

In production `app` also carries the ceilings Chromium needs (`mem_limit: 1g`, `memswap_limit: 1g`, `pids_limit: 256`, a 256 MB `noexec` tmpfs at `/tmp`): the measurement and the reasons are in [Email & PDF rendering](returns.md#pdf-pipeline). Under podman-compose `memswap_limit` is ignored; see [the compose provider](../build/docker-and-podman-podman.md#the-compose-provider-behind-podman-compose).

#### Integrations (opt-in)

Nothing under `src/` imports either of them, names it, or fails when it is absent — it receives, and that is
all. It is demo furniture in the same sense as the seeded catalogue, which is why it is gated
rather than always-on.

### From `understand/api-standards.md`

### From `understand/write-methods-errors.md`

#### Content-Type: 415

Any write (`POST`, `PUT`, `PATCH`, `DELETE`) that declares no body is listed with no types at all
(`types: []`), and the guard refuses ANY body on it, `{}` included, `details.accepted` empty. An
action button (`POST /users/{id}/deactivate`) therefore never drops a `{"reason": …}` with a 200:
the sender is told the field was not read. The contract declares the 415 on every such operation.
For a `DELETE` that is also why `DELETE /products/{id}` takes no `{hardDelete}`
body: a client or gateway that drops it would turn a hard delete into a soft one, so the flag lives
in the query or the `/hard` path and a body is refused instead of ignored.

#### A known path with the wrong method

- **`Allow` is sorted**, with HEAD beside GET and `OPTIONS` on every path: every served path
  answers it, and a 405 must list what the resource supports (RFC 9110 §15.5.6). The 405 and the
  `OPTIONS` answer (below) take it from one function, so they never disagree. The guard never
  judges `OPTIONS` itself: that answer runs before any router.
- **A trailing slash is the same path.** `/things/` reads as `/things`.
- **A literal path wins over a templated one.** `DELETE /products/facets` would otherwise
  read `facets` as the `{id}` of `/products/{id}` and answer 404, so the guard runs a second
  time before the routers, for any path a more specific route shadows (not only paths with no
  `{param}`).
- **A module this build does not serve stays a 404**: its paths are in the table, but nothing is
  mounted to ask.
- **Not declared per operation.** The 405 belongs to a request that matched no operation, so no
  operation's `responses` could carry it; its code, `METHOD_NOT_ALLOWED`, is in the contract's
  `x-error-codes`.
- **Swept over the whole spec.** `tests/integration/method-not-allowed.test.ts` asks every path of
  `openapi.yaml` with every verb it does not declare and expects 405 plus the exact `Allow`. It
  asks as an admin. The early 405 guard runs before a module's own auth, so an undeclared method
  on a no-parameter path, or one a more specific template shadows, answers 405 whoever asks; `OPTIONS` already gives `Allow` to anyone.

#### `OPTIONS` says what a path accepts

- **No `Content-Length` on the 204** (RFC 9110 §8.6).
- **Same `Allow` for an allowed, a refused and an absent Origin.** A refused Origin gets no
  `Access-Control-*` headers, so the browser still fails the call.
- **`Allow` lists `OPTIONS`**, the same as the 405.
- **A literal path wins**: `/products/facets` answers `GET, HEAD, OPTIONS`, not the `/products/{id}` set.
- **`Accept-Patch`** is the media types the contract declares for that path's `PATCH` body.
- **A module this build does not serve** is a 404 for a plain `OPTIONS`, like any other method.

### From `understand/strategic-ddd-subdomains.md`

| Subdomain    | Meaning                                                         | Here, for example                                   |
| ------------ | --------------------------------------------------------------- | --------------------------------------------------- |
| `core`       | the reason the product exists — worth entities and invariants   | `products`, `orders`, `cart`                        |
| `supporting` | specific to this business, not a differentiator — keep it plain | `payments`, `delivery`, `inventory`                 |
| `generic`    | a solved problem, interchangeable with something bought         | `antibot`, `audit-logs`, `locales`, `site`, `users` |

#### 4a. Core and shop — an enforced fact, not a naming convention {#4a-core-and-shop}

The API docs' "Core" family is the platform (every `tier:core` module), NOT the DDD core
subdomain: products, orders and cart are the core subdomain here and sit under "Catalogue" and "Buying".

### From `build/contract-fragmentation-state.md`

#### Contract fragmentation: the products example and current state

Part of [Contract Ownership & Fragmentation](../build/contract-fragmentation.md): a worked example (`products`) and where each bundle stands today.

#### Practical example: the `products` module

`products` owns everything about itself, its slice of the contract included:

```
src/modules/products/
├── module.ts        name, mounts [{ basePath '/products', routes }], locales
├── routes.ts        the express router
├── controllers/     request handling
├── services/        business rules
├── repository.ts    persistence
├── model.ts         the mongoose schema
├── events.ts        what it publishes and subscribes to
├── openapi.yaml     its paths and the schemas only it uses
├── probes.ts        requests the contract cannot describe
├── locales/         its own copy
└── tests/           its own specs

scenarios/products.ts its own seed data — outside src/, see Demo profile
```

Its `openapi.yaml` holds every operation under `/products`:

```
/products                /products/search      /products/facets
/products/{id}           /products/{id}/restore
/products/{id}/hard
```

### From `understand/request-flow-strategies.md`

- **Entity translations** (`PUT`/`PATCH /locales/translations/{entityType}/{id}`) and the locale
  entries bulk import (`PUT`/`PATCH /locales/{locale}/apps/{app}/entries`) are hand-written.
  Their bodies differ by verb where it matters: a PATCH locale entry merges field by field (a
  `null` clears one), a PUT states each locale whole.
- **PUT-only resources** — `PUT /locales/{locale}/apps/{app}/entries/{entryId}`,
  `PUT /cart/shipping-method`, `PUT /account/addresses/{id}/default` —
  have no PATCH.

- **The factory reads the clearable fields off the schema itself** (`clearableFields`: every field
  that accepts `null`), so nobody keeps the list by hand. A field that cannot be `null` is
  required by the PUT schema instead.
- **`keptWhenOmitted`** names fields outside the PUT representation that are nullable yet must
  survive an omission — `imageUrl`, whose only writer is an upload. An explicit `null` still
  clears it: the field is unset and the old file and thumbnail are deleted after the save.
- **`completeReplace`** is the PUT-only hook for a keyed map the schema alone cannot name: a
  product's `translations` sets every stored locale the body left out to `null`, the signal a
  PATCH uses to delete one.
- **A cleared field is unset on disk, never a stored `null`.** `clearedOrValue`
  (`@infrastructure/persistence/changes`) turns the change-set's `null` into `undefined`, which
  `.save()` writes as `$unset`.
- **The module's `update()` audits itself.** The factory never records an audit entry, so no
  update is logged twice.

### From `build/testing-and-docs.md`

#### Where test data comes from

| Source                            | Repo | What it is for                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scenarios/<name>.ts`             | BE   | **The records themselves** — the demo catalogue, the named accounts, the address books and wishlists. One per module, outside `src/` entirely; tabled by `scenarios/module-fixtures.ts`'s `moduleFixtures` and walked by `scenario:apply`. Orders, payments, shipments and audit entries are deliberately absent from this table — `scenarios/flows/` PRODUCES those by driving the seeded shop, not by seeding rows for them |
| `src/modules/<name>/factories.ts` | BE   | **Arbitrary throwaway entities** — "give me _a_ product, I do not care which, and let me override one field". The opposite need to a fixed demo dataset. `make*` builds a payload; `src/modules/<name>/tests/factories.ts` beside it adds `create*`, which persists so the model's hooks run. The same builder the demo records use, which is why the two cannot drift                                                        |

#### The three questions, and why none absorbs another

- **"Give me _the_ demo data."** → `scenarios/<name>.ts`, seeded by `scenario:apply` and checked by `shop.test.ts`. Not in `SHARED_FILES`, so the paired frontend keeps no copy and reads this repo's API instead. Fixed, and the one a human sees on screen. The frontend's `cy.loginAs('user')` types its credentials into a real form served by this repo's demo profile, so it cannot be randomised or generated.
- **"Give me _a_ product, I do not care which."** → the module's `factories.ts`. The opposite need: fresh, isolated, overridable per test, and never the demo data — 25 test files would interfere with each other if they shared rows. It is the same builder the demo records go through, so "a product" and "the demo product" cannot disagree about what a product is.
- **"Give me one the API must _reject_."** → `contract-data.ts`. Derived from the zod schemas so each payload violates exactly one declared constraint. Nothing else here can produce something deliberately illegal, which is the difference between a contract test and a factory.
  Merging any two would mean one of those questions stops being asked. The one merge worth doing — the demo dataset, once written out by hand on both sides — is the one already done: it has a single home here.

### From `understand/defences/files-and-uploads.md`

#### Stored file lifetime

An unbounded upload route isn't the only way to fill a disk — a bounded one still leaks if nothing
ever deletes what it replaces. Lifetime follows the DOCUMENT that references the file, not a
counter: three rules, applied identically to a product's `imageUrl` and a user's avatar.

| Attack                         | How it works                                                          | This boilerplate                                                                                                                                                                                                                                                                                 |
| ------------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Orphaned files never reclaimed | replacing an image forever, or deleting the row, leaves the old bytes | `imageStore.remove(old)` runs after the save that overwrote a role's `imageUrl`, and again on a HARD delete — never on a soft delete, which is a restore waiting to happen. Bounds one account to its one CURRENT image, not every image it ever held — `products/services/`, `users/services/`. |

#### A client never names a path

| Attack (OWASP API1, BOLA)                                | How it works                                                                                                                                      | This boilerplate                                                                                                  |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Point your avatar at a product's file, then clear it     | the next replace deletes "the old image", now someone else's; two requests per image                                                              | a string `imageUrl` is a `422` before any service runs; `readUploadedImage` drops a body string it is ever handed |
| The same through a multipart `imageUrl` text part        | multipart bodies validate against the same JSON schema, so the text part reached the same fallback                                                | same schema, same `422`; `tests/integration/image-acl.test.ts` drives every door in both encodings                |
| A stranger fills the disk through `POST /account/signup` | the one upload route with no account behind it: 20 uploads of 5 MB a minute per IP (`NODE_UPLOAD_RATE_LIMIT_MAX`) with the default `none` antibot | signup is JSON-only and mounts no upload middleware; the avatar is a follow-up `PATCH /account`                   |

An order line does not participate in any of this: it never stored an image to begin with. It
keeps the catalogue product's id and resolves the picture LIVE, `null` once that product is gone —
so a hard delete can free a product's image without leaving a broken link in someone's order
history. See `orders/services/current.ts`.

### From `build/testing-quickstart.md`

```bash
npx jest --watch src/modules/products
```

### From `build/contract-request-data.md`

- **Cross-field rules.** `SignupBody.passwordConfirm` has its own independent `.min(8)`, with no `.refine()` tying it to `password` — the "must match" rule lives in application code, not the schema. `FIELD_OVERRIDES` relinks `passwordConfirm = payload.password` after generating (for `signup`, `changePassword`, `confirmPasswordReset`), and the relink is skipped only for the one test case where `passwordConfirm` itself is the field under test.
- **Strings for an arbitrary `pattern`.** Producing a value from a regex is a whole library's worth of work, and not worth it for a handful of patterns. `tests/support/pattern-samples.ts` holds a hand-written sample per tricky pattern, keyed on the regex source, and `satisfyPattern()` **throws** when a pattern has no entry — because ignoring the `pattern` would hand the endpoint a payload the contract forbids, and the resulting 422 would read as an endpoint bug rather than a generator gap. The fuzz generator reads the same table; see [Fuzz Testing](../build/fuzz-testing.md#the-tripwires-on-itself).
- **Referential validity.** `CreateOrderBody.userId` / `items[].productId` are opaque strings to the schema — nothing in `openapi.yaml` can say "must reference a real document". The test file creates a real product and a real user first (the `world`) and `FIELD_OVERRIDES` patches their ids in, again skipping the patch for whichever field a given `invalidPayloads()` case is actually testing (skipping it wrongly would silently "fix" every one of that field's own violation cases — worth knowing if you're extending this pattern to a new endpoint).

#### Real findings, left as findings

The usual source is a model that `.extend()`s a generated body (`src/modules/users/model.ts`,
`src/modules/products/model.ts`). `.extend()` REPLACES a field outright, so an override that forgets
a constraint silently drops it. The models restate each bound for that reason, and this layer is
what fails when one is missed.

### From `understand/image-processing.md`

#### Where the code lives

| Concern              | File                                                    |
| -------------------- | ------------------------------------------------------- |
| `products` writeback | `src/modules/products/repository.ts` → `writebackImage` |

It also makes `db.products.find({ pendingImageKey: { $exists: true } })` the answer to "which
records are stuck on the placeholder", with the dead-letter queue explaining why.

#### Who owns an upload

A refused write must not leave its image behind, and no controller should have to remember that.
The upload middleware installs a close hook: when the response ends 4xx/5xx and no write has
claimed the upload (`claimUpload`, `@infrastructure/http/uploads`), the hook deletes it. A write
that succeeds claims it. `writeWithUploadedImage` claims for the update controllers; the three
controllers that read the upload by hand (create product, create user, replace a note cover)
claim themselves. The hour of grace in the reaper covers an upload promoted but not yet saved.

### From `understand/start.md`

#### Main strategies already present in the code

- **Contract first**: the [API section](../build/api-contracts.md) starts from [`openapi.yaml`](../build/openapi-workflow.md#openapi-is-the-source-of-truth).
- **Modular domains**: every domain lives in one folder under `src/modules/`, and adding one is a folder plus `npm run regenerate`; removing one is `rm -rf`. See [Modules](../understand/modules.md).
- **Layered backend**: routes → middlewares → controllers → services → repositories → models, _inside_ each module. See [Layers](../understand/layers.md).
- **Database isolation**: [Mongoose](../understand/mongodb-mongoose.md) queries stay near repositories, not scattered through controllers.
- **Fail-open optional infrastructure**: [Redis](../understand/redis-cache.md), [Winston](../operate/winston.md), [Tempo](../operate/tempo.md), and [product analytics](../understand/analytics.md) improve behavior when configured, but the app keeps running when they are disabled.
- **Promise-oriented style**: the codebase often prefers promise chaining over large `async` / `await` + `try/catch` blocks.
- **Boilerplate over product detail**: examples are intentionally generic so the same shape can be reused in other variants.

### From `build/docker-and-podman.md`

#### Running the gate in a container

**What the production image leaves out**: every `src/**/tests/` directory and every
`src/**/factories.ts`. The build stage deletes them after the type-check gate and before the runtime
`COPY`, so the image carries no test, no builder that writes past a service's domain rules and no
fixture. Lint refuses a production import of any `factories` file, which is what makes the deletion
safe. The test doubles (a fake payment provider, a mail log) are not deleted: they were never in
`src/` — they live in `scenarios/`, which the image does not copy.

### From `understand/redis-cache-workers.md`

#### Why there is no cross-instance broadcast

```mermaid
sequenceDiagram
    participant C1 as Client A
    participant W1 as Worker 1
    participant R as Redis (shared)
    participant W2 as Worker 2
    participant C2 as Client B
    participant M as MongoDB
    C1->>W1: PUT /products/42
    W1->>M: update
    W1->>R: ZRANGE prefix:tag:products 0 -1
    W1->>R: DEL those keys + the tag index
    Note over R: the cached answers no longer exist<br/>for anyone
    C2->>W2: GET /products
    W2->>R: GET prefix:key:...
    R-->>W2: (miss)
    W2->>M: re-read
    W2->>R: SET + ZADD (fresh entry, new TTL)
    W2-->>C2: fresh response
```

#### When invalidation cannot reach Redis

`reachable: false` means the pre-write response is still cached and will be served until its TTL
expires: a customer edits a product, gets a 200, and the catalogue shows the old one for up to an
hour. The response has already been sent by then, so observability is the only move left —
`invalidateCacheTagsLogged` logs at `error` and increments `cache_invalidation_failures_total{tag}`.
A non-zero rate on that counter means some endpoint is serving a stale answer to somebody.

### From `understand/tactical-ddd.md`

#### Totality is checked at every step, not at the end

`Number.MAX_VALUE` is a finite price whose product with a quantity is not. Once one term is
`Infinity`, a later negative term makes the running total `NaN` — which reaches the customer as a
blank price. So every construction point funnels through one private `asMoney`, which answers
"nothing owed" for anything non-finite, and normalises `-0` away as a second spelling of an amount

### From `understand/defences/infrastructure.md`

#### A boot that refuses

| Attack                          | How it works                                       | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Security misconfiguration       | debug on, sample apps, permissive ACLs left as-is  | The app refuses to start if `NODE_TOKEN_ACCESS` / `NODE_TOKEN_REFRESH` (only in `jwt` session mode: a `cookie` deployment signs nothing) / `NODE_TOTP_ENCRYPTION_KEY` / `NODE_METRICS_TOKEN` (and, in production only, `NODE_DEVICE_COOKIE_SECRET`) are unset, still the shipped placeholder, or not 32+ bytes of hex or base64 (`NODE_METRICS_TOKEN` may stay unset — the app boots and the metrics route answers 503 — but not be weak); also on a missing `NODE_URL`, a production `NODE_CORS_ORIGIN` or `NODE_FRONTEND_URL` that is unset or empty (an explicit localhost value is accepted), and an SMTP host configured without its credentials — `infrastructure/config/define.ts` owns the mechanism, each module's `config` slice owns its own variables, `app/config.ts` lists the app's own and SMTP's                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Secrets in environment / images | `.env` in the repo, `ENV` in a Dockerfile, CI logs | In production every credential and key is a file mounted into only the services that need it, not an environment variable — `docker inspect` shows none (`OTEL_EXPORTER_OTLP_HEADERS`, which the trace exporter reads from the environment itself, has a file form too: `NODE_OTEL_EXPORTER_OTLP_HEADERS_FILE`, [OpenTelemetry](../operate/opentelemetry.md#configuration)), and the Mongo root password is not in the app at all ([Secrets](../operate/first-deploy.md#secrets)). One exception: the bundled Garage's key (`media` service) is a plain environment variable (`MEDIA_SECRET_KEY`, also in `docker inspect`), because Garage reads its default key only from the environment and its image has no shell to read a file with; the app and the workers still read the same key as a file. Starting Garage without that default key, and creating the bucket and key through its admin API from `setup`, is the hardening path if it matters ([Garage](../operate/garage.md)). `.dockerignore` keeps `.git`, `.env`, coverage and reports out of the image. The seed interlock refuses production outright, and refuses everywhere else too when any seed account is still logging in with its committed, public fallback password — `scenarios/apply.ts`, `scenarios/accounts.ts` |
| Time / clock drift              | token expiry and log ordering become unreliable    | The TOTP window tolerance absorbs small drift — `account/two-factor/totp.ts`. NTP on the host is the deployment's: [Clock](../operate/deployment-hardening.md#clock).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

### From `understand/tactical-ddd-money.md`

#### The boundary, which is the whole design

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 40}}}%%
flowchart LR
    IN["product.price<br/>shippingCost<br/><i>decimal, unknown</i>"] -->|toMinorUnits| M["Money<br/><i>integer cents</i>"]
    M -->|addMoney / scaleMoney| M
    M -->|toDecimalString| OUT["totalPrice<br/><i>decimal, contract</i>"]

    classDef exact fill:#dcfce7,stroke:#16a34a,color:#111827,stroke-width:2px;
    class M exact;
```

#### Totality is checked at every step, not at the end

`Number.MAX_VALUE` is a finite price whose product with a quantity is not. Once one term is
`Infinity`, a later negative term makes the running total `NaN` — which reaches the customer as a
blank price. So every construction point funnels through one private `asMoney`, which answers
"nothing owed" for anything non-finite, and normalises `-0` away as a second spelling of an amount
with one meaning.

### From `build/testing-and-docs-not-done.md`

**Why it is not here.** A budget is only meaningful against a workload, and this repository's
workload is a demo shop with a few dozen seeded rows. A p95 measured against that says nothing about
a fork's catalogue of two hundred thousand products, so any number committed here would be inherited
as authoritative while being meaningless — worse than no number.

### From `build/mutation-testing-ratchet.md`

#### Agnostic before applicable

This repository is a boilerplate. The demo is a small shop, and a real shop built from it will have
far more product code than this — but that code is written once, by whoever forks it. What every
fork inherits _unchanged_ is the core: the cache adapter, the queue adapter, the upload pipeline,
the auth service, the error interpreter. A bug there ships to every project that ever started here.

### From `understand/redis-cache-refresh.md`

#### Refresh-ahead: no stampede when a hot key goes stale

A popular key expiring is a cache **stampede**: every request being served from it misses at the
same instant, and all of them run the same expensive query. `scopeKey` answers `true` for
every cacheable caller (see [No caching depends on who is asking](../understand/redis-cache.md#no-caching-depends-on-who-is-asking)),
so the crowd behind one entry is exactly that — every visitor to `GET /products` who reads the
published catalogue, guest or logged-in alike, shares one entry; a caller who sees more bypasses
Redis and has no crowd to be part of.

### From `build/unit-testing.md`

#### `tsconfig.jest.json` — why it isn't just `tsconfig.json`

- `module`/`moduleResolution: "node16"` — the app imports subpath exports (`@opentelemetry/semantic-conventions/incubating`), which only `node16` resolution understands. Without it, `src/app.ts` can't be imported by a test at all — which is exactly what [Integration Testing](../build/integration-testing.md) and [Contract Testing](../build/contract-testing.md) need to do.
- `isolatedModules` is deliberately **not** set, despite ts-jest's own warning asking for it. Setting it stops ts-jest downlevelling `await import(...)` to `require()`, and a dynamic import in `src/modules/products/tests/integration/service.test.ts` would fail under Jest's CJS VM. The warning is noise; fixing it would not be.

### From `build/api-contracts.md`

#### REST patterns used here

- Keep URLs resource-oriented (`/products`, `/products/:id`, `/orders/search`).
- Keep controllers thin and move reusable rules into services.
- Reuse shared schemas, parameters, and responses inside [`openapi.yaml`](../build/openapi-workflow.md#openapi-is-the-source-of-truth).
- Keep response handling consistent so auth, caching, metrics, and tracing can plug into the same request path.
- Treat the sample entities (`users`, `products`, `orders`, `cart`, `observability`) as examples of API patterns, not product law.

### From `understand/sessions.md`

#### The countdowns a session answer carries

The idle answer is not kept for private pages. A public page (a product, a search) refuses an idle
bearer with the same `401 SESSION_IDLE` instead of serving the person as a guest, so the client
learns why the session ended and an editor who only browses is not silently logged out by the
clock. The same holds for an expired or revoked bearer (`401 invalid_token`); see
[A bad bearer on a public page](shop.md#a-bad-bearer-on-a-public-page).

### From `build/mutation-testing-sweeps.md`

#### The diff run, and why it can fail when the full sweep cannot

**Cost.** Whole-file scope makes this minutes, not seconds: a four-file diff measured 402 mutants,
and `products/repository.ts` alone is 196. Budget tens of minutes on a PR that touches a large
service.

### From `build/mutation-testing-ruler.md`

#### What is still excluded, and why

Measured on `src/modules/products/repository.ts` — 196 mutants, a file with no unit tests at all
and a thorough integration suite — on 2026-08-27, back when the two rulers still existed separately:

## Read next

- [Product states and backorder](./products-states.md) — a deeper page of this module
- [Modules overview](./start.md) — the whole context map
- [`locales`](./locales.md) — the `translations` collection and its own admin door
- [Internationalisation](../understand/i18n.md) — the resolve/fallback mechanism translated content runs on
- [MongoDB & Mongoose](../understand/mongodb-mongoose.md) — what a repository and a model are
- [Strategic DDD](../understand/strategic-ddd.md) — why `conformist` is the label on the `cart → products` arrow, the one this module's pages document
- [Events & Logging](../understand/events-and-logging.md) — the bus `product.deleted` travels on
- [Contract Ownership & Fragmentation](../build/contract-fragmentation.md) — how this module's `openapi.yaml` reaches the root document
