---
type: concept
audience: [developer]
---

# shop

The shop itself: its time zone, where goods come back to, what it ships to, and the one currency it trades in.

::: tip At a glance
**Owns** — the shop itself: the time zone its days follow, the one currency it trades in, the
countries it ships to, where returned goods go and who pays the postage, and the backorder promise
in days. One public read, `GET /shop`. Who runs the site (legal name, address, VAT number) is
[`site`'s](./site.md#operator-identity), not the shop's.
**Depends on** — `site`, for the operator's postal address (the VAT country and the return
fallback) and phone (the shop tier reaches the core, never the reverse). Eight modules read it: `orders`, `products`, `cart`, `delivery`,
`invoicing`, `payments`, `returns` and `stats`.
**Breaks if you change** — the `Shop` wire shape, which the paired frontend reads once into its
shop store: price inputs and the address form's country list draw on it. The legal pages do not:
they read `GET /config`, so a project without the shop keeps them.
:::

## Its neighbourhood

<!-- module-graph:shop:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    shop["shop<br/><i>this module</i>"]
    cart["cart"]
    delivery["delivery"]
    inventory["inventory"]
    invoicing["invoicing"]
    orders["orders"]
    payments["payments"]
    products["products"]
    returns["returns"]
    shop_tasks["shop-tasks"]
    site["site"]
    stats["stats"]
    tax_rules["tax-rules"]

    cart --> shop
    delivery --> shop
    inventory --> shop
    invoicing --> shop
    orders --> shop
    payments --> shop
    products --> shop
    returns --> shop
    shop_tasks --> shop
    stats --> shop
    tax_rules --> shop
    shop --> site

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class cart,orders,products core;
    class delivery,inventory,invoicing,payments,returns,shop_tasks,stats,tax_rules supporting;
    class site generic;
    class shop centre;
```

<!-- module-graph:shop:end -->

## The story

**It exists because none of these settings is an order concept.** They sat in `orders` only so
that `invoicing`, `delivery` and `returns` — which import `orders` — could read them without a
cycle. That is a reason about the import graph, not about the business, and every new shop-wide
setting made `orders` more of a hub. Every commerce platform models the shop apart from its orders
(Shopify's `Shop`, Saleor's `shop` query, Medusa's Store module).

**Everything is read live, per call.** The readers (`shopCountry`, `shopTimezone`, `traderPhone`,
`shopCurrency`, `shipToCountries`, `returnAddress`, `returnPostagePayer`) ask the config slice on
every call, so a test varies a setting per case and a deployment corrects one with a restart.

**`GET /shop` publishes `minorUnits`**, the places of the shop currency (2 EUR, 0 JPY, 3 KWD). Amounts travel as decimal strings that carry their own scale, so the one client that has to know it up front is a price input that starts empty (`ProductCreate`); no ISO table lives in the client.

**The seller's identity is not here.** The Consumer Rights Directive (Art. 6(1)) wants the
trader's identity, address, phone and email before the contract, and the e-Commerce Directive (Art. 5) wants the VAT number, but any online service owes its provider identity, so
[`site`](./site.md#operator-identity) owns it and serves it on `GET /config` as `operator`.
The shop reads it: `shopCountry()` is the operator's country, and a return with no address of its
own falls back to the operator's. Not published: the bank-transfer details, which travel on each
order and stay with `payments`.

**`GET /shop` publishes `timeZone`** (an IANA name). The promised days (`releaseDate`,
`restockDate`, `agreedAt`, `expectedAt`) are sent and answered as plain `YYYY-MM-DD` days of this
calendar, so a screen never needs it to print one; it is there for a screen that has to name the
calendar. Google AIP-142 and Zalando's guidelines both want a calendar day as a `date`, with an
IANA zone named beside it.

**Required at boot.** The time zone, the operator's identity (`NODE_LEGAL_NAME`, `_STREET`, `_CITY`, `_ZIP`,
`_COUNTRY`) and its phone, which `site` leaves optional
(the withdrawal form's "To" row prints it; CRD Art. 6(1)(c), Directive 2011/83/EU as amended). A
project without this module boots with no phone. The return address stays optional: one that is
only partly set reads as none and falls back to the operator's postal address, rather than telling
a customer to post a parcel to "Via Roma, ".

**One currency, no per-product override.** `NODE_DEFAULT_CURRENCY` is read here and nowhere else.
A shop that ever needs a second currency needs a real design, not several modules quietly reading
the same variable.

## Configuration

These settings are deploy-time env on purpose: a correction is a restart, not an admin screen. Commerce platforms keep them in a database; this boilerplate declines to become one.

| Variable                                             | Meaning                                                                                                                                                                                                |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NODE_LEGAL_*`                                       | The operator's identity, owned by [`site`](./site.md#operator-identity); the shop requires its name, address, country and `NODE_LEGAL_PHONE` at boot and reads `NODE_LEGAL_COUNTRY` as the VAT country |
| `NODE_SHOP_TIMEZONE`                                 | The IANA zone whose calendar numbering series and reports follow                                                                                                                                       |
| `NODE_RETURN_ADDRESS_*`, `NODE_RETURN_POSTAGE_PAYER` | Where returns go (default: the operator's postal address; the country is a two-letter code, upper-cased at boot) and who pays the postage                                                              |
| `NODE_SHIP_TO_COUNTRIES`                             | Countries a physical order ships to, ISO 3166-1 alpha-2 in any case, upper-cased at boot (default: the operator's country)                                                                             |
| `NODE_DEFAULT_CURRENCY`                              | The one ISO-4217 currency, `EUR` by default; an unknown code is refused                                                                                                                                |

## Margins and the shop's time zone {#margins-and-time-zone}

Where the code gives a date some margin, and where a date follows `NODE_SHOP_TIMEZONE`.
Paths are under `src/modules/`.

**Margin added, counted in UTC:**

| Date                    | What the code computes                                                                                                                           | Where                                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Withdrawal window       | 30 days by default, 21 at least (`NODE_WITHDRAWAL_PERIOD_DAYS`), to the end of that UTC day; a withdrawal is still accepted for one UTC day more | `orders/config.ts`; `withdrawUntilFrom`, `withdrawalClosesAt` in `orders/domain/withdrawal.ts` |
| Guarantee               | 2 years (`CONFORMITY_YEARS`) plus 7 days (`CONFORMITY_MARGIN_DAYS`), to the end of that UTC day                                                  | `conformityUntilFrom` in `orders/domain/withdrawal.ts`                                         |
| Account deletion        | after 30 days by default (`NODE_ACCOUNT_DELETION_GRACE_DAYS`), never later than the same date next month at 00:00 UTC                            | `deletionPurgeAt` in `account/config.ts`                                                       |
| Privacy contact request | only its to-do's due date: the same date next month at 00:00 UTC                                                                                 | `contactDueAt` in `tasks/services/contact.ts`                                                  |

See [the withdrawal window](./orders-withdrawal-and-hold.md#the-withdrawal-window).

**The shop's time zone:**

| Date                             | Where                                                                                                      |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Invoice year and printed date    | `invoicing/services/numbering.ts`; the zone is frozen on the document (`timezone` in `invoicing/model.ts`) |
| Order number year                | `orders/services/order-numbering.ts`                                                                       |
| VAT rates: their start days      | `startOfShopDay` in `tax-rules/services/entries.ts`                                                        |
| Reports                          | `stats/services/range.ts`, `invoicing/services/stats.ts`                                                   |
| Promised days                    | `shopDayOf` in `shop/service.ts`                                                                           |
| Withdrawal refund: its due day   | `withdrawalRefundDueBy` in `orders/domain/withdrawal.ts`                                                   |
| Pay-by date in the transfer mail | `payments/emails.ts`                                                                                       |

**Payment dates:** the backend takes an instant (`receivedAt`); the frontend's form applies the shop's zone to the day staff type.

## Why `GET /shop` is not in `GET /config` {#not-in-config}

`GET /shop` is **not** in the public config answer. The shop is removable, and a core answer may not reach it, so the client asks for both in parallel. That is why the operator's legal identity is in `GET /config` and not on `/shop`: a project without the shop still prints it.

## Its demo profile

One process, no Docker by default: `scenarios/run-server.ts` resolves a Mongo through `startEphemeralMongo()` — the same resolver the test suites use — points `NODE_DB_URI` at the `demo` database on it, force-disables Redis and RabbitMQ — a supported deployment shape that `/observability/health` reports as `disabled` rather than as an error — raises the rate limits to the test allowance, and calls `createApp().start()` exactly as any other profile's `src/serve.ts` would. Unset `NODE_TEST_MONGO_URI`, kill the process, and nothing survives it; set it, and the shop is still there on the next boot.

## Its audit prompt

| File                                   | Asks                                                                                                                                  | Writes to                                |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `scripts/audit/staff-control/SKILL.md` | Which money and outside-world flows fail silently, strand a record, automate a per-case guess, or alert staff who have no instrument? | `tmp/reports/audit-<run>/staff-control/` |

## How a scenario is built

A scenario has two halves. The rows a shop starts with are seeded: the catalogue, the languages, the accounts, the address book. Everything a shop accumulates is produced by using it: the flow runner signs each account in and drives the real endpoints, so every order carries the payment, stock movements, reservation, shipment and audit entries the application itself wrote.

## Start the frontend

A demo on another port (`NODE_PORT=3101`) needs `VITE_API_URL` changed to match. The sign-in accounts are in [The named accounts](users.md#the-named-accounts).

## Who it is for

**The paired frontend, mostly.** `boilerplate-vue-frontend`'s dev server and its default e2e suite run against this profile instead of a hand-written mock of this API — its shard runner boots one instance per shard (ports 3101+), so four Cypress processes each own a private universe. That is the deal the two repos struck when the frontend retired its MSW layer: one implementation of the behaviour, served by the code that owns it, with determinism coming from the seeds rather than from an imitation. See the frontend's `docs/build/demo-profile.md` for its half of the story, and [Testing & Docs](../build/testing-and-docs.md) for what the pairing catches.

Two values the paired e2e suite needs from the demo backend, both set in `scenarios/run-server.ts` or by whoever boots it: the payment webhook secret ([Payments](payments.md#the-webhook-rate-budget)) and the webhook sink URL ([Test doubles](../build/test-doubles.md#what-is-a-double-and-what-is-not)).

Two things it needs from the SSRF guard and the mailer live next to it as [test doubles](../build/test-doubles.md): the `outbox` mail transport behind `GET /__test/emails`, and the webhook sink's exempt origin (`NODE_WEBHOOK_DEMO_SINK_URL`, port included).

## Bodies and status codes

```
→ { "scenario": "shop" }        // or omit the body entirely for the same default
← 204, no body

→ { "scenario": "not-a-real-name" }
← 400 problem+json, errors[0].message: unknown scenario: "not-a-real-name"

→ { "scenario": 42 }            // not even a string
← 400 problem+json, errors[0].message: unknown scenario: 42
```

`GET /__test/emails`:

```
← 200 { "emails": [] }                          // nothing sent since the last restore
← 200 { "emails": [{ "to": "...", "subject": "...", "...": "..." }] }
```

## The persona accounts

One persona is banned from the start. It is separate from `marcus`, whom the shop flow bans through the API so the audit
trail records it; the persona exists so `blank` carries a banned account too.

## The staff accounts

Four more logins, each holding exactly one role. Three are tenant roles (the warehouse is the
shop module's own account, in `src/modules/shop/personas.yaml`, with its id in `scenarios/shop.ts`); the operator holds a
platform role only, with no tenant membership, so it holds none of a tenant's keys. Each password is
`NODE_SEED_<NAME>_PASSWORD`.

Their logins, roles and starting state (`manager`, `warehouse`, `support`, `operator`) are entries of
`accounts` in `shared/scenarios/personas.generated.yaml`.

Why once, and why a copy: see [How a scenario is built](../build/demo-profile-seeded.md#how-a-scenario-is-built).

## The scenario registries are generated

Nothing central lists the shop. Each file declares what it is, and `npm run regenerate` collects them; the list is in [The scenario registries are generated](../build/demo-profile-seeded.md#the-scenario-registries-are-generated).

## The live entry

`npm run e2e:live` (`scenarios/run-live.ts`) is the demo's reset on top of the real stack: real Mongo,
Redis and RabbitMQ, the mail going out by SMTP, a worker (`e2e:worker`) beside it. It exists so the
frontend's live run resets with one request instead of a process that boots the app and drives the
shop's history again for every spec.

## The s3 rig

```sh
bash docker/e2e-media-rig.sh     # the five image specs; E2E_SPEC=<glob> picks others
```

## Customer mail

**A customer mail that tells of a committed fact is sent from a listener on an outbox event.** The
module that owns the fact writes the event in the act's transaction, and the same module listens to
it and sends. The full list of mails, with the trigger of each, is
[Mails we send](../understand/email-and-rendering.md#mails-we-send); this page only says which way each one is sent.

**Sent inline, after the commit (the exceptions).** These have no event to hang off, or answer a
request the caller is waiting on, so the service sends them itself:

- `payments.transfer-instructions` and `payments.transfer-expired` (`payments/services/notify.ts`)
- `orders.purchase-hold-placed` (`orders/services/purchase-hold-records.ts`)
- `tasks.erasure-notice` (`tasks/services/personal-data.ts`)
- `stock-alerts.back-in-stock` (`stock-alerts/service.ts`)
- the tracking-code notice of `delivery.shipment-shipped` (`mailTrackingChanged` in `delivery/services/notify.ts`)
- the account links

**Events that skip the outbox.** `cart.lines_removed`, `cart.merge_refused` (`cart/services/cleanup.ts`, `merge.ts`) and `cart.digital_cross_border_paused` (`cart/services/digital-rules.ts`: a refused checkout commits nothing for an outbox row to join),
`wishlist.items_removed`, `order.purchase_hold_placed` and `order.tax_rate_missing` are emitted in-process: a crash between the commit and the emit loses them.

Why: a listener covers every path that announces the fact (a request, a sweep, a recovery job), and
a crash between the commit and the send no longer loses the mail. The rules that come with it are in [Mail from an event](../understand/outbox.md#mail-from-an-event).

## Getting Started

From a fresh clone to a browsable API with demo data. Five minutes, no manual editing; the commands are in [Run it locally](../build/run-locally.md).

## Explore the API without writing a client

`contract.generated.bruno.yml` carries one request per operation the contract declares, pre-filled with **values the seeded database actually holds**.
Import it into Bruno and start clicking; `POST /account/login` already carries credentials that work.

## Which database am I looking at?

The repo ships **one** dataset — the `shop` scenario. What changes between the ways of starting it is
not the data, it is which mongod receives it and who put it there.

## "I destroyed the volumes, and the data was back"

`npm run host -- dev` did not put it there. `compose up` starts two things that matter here — the
`database` container and the `app` container — and `app`'s startup command is
`docker/ensure-deps.sh && npm run db:bootstrap && npm run dev:docker`. The container seeded the fresh volume before it began
serving.

Your host process then connects to that same mongod and finds a furnished shop. Two app processes,
one database.

A deployment never runs any of it: `docker/deploy.sh <client>` starts the stack and its one-shot
`setup` runs `db:sync`, then `access:bootstrap`, then `tax-rules:bootstrap`, then `invoicing:bootstrap` (the same scripts as `npm run deploy:setup`, started with `node --import tsx` because the image has no npm), which upserts the shop row, writes the starting VAT rates and the starting invoicing settings into empty stores, and
nothing else, and `scenario:apply` refuses outright unless `NODE_ENV` is `development` or `test`.
See [Deploy and rollback](../operate/deploy-and-rollback.md).

## Commands

| Script                          | What it does                                                                                    |
| ------------------------------- | ----------------------------------------------------------------------------------------------- |
| `npm run scenario:apply [name]` | Seed an empty database with a scenario (`shop` by default, or `blank`). Refuses a non-empty one |

## What gets seeded

The accounts each scenario creates are listed in [Demo profile](users.md#the-named-accounts).

Fixed `ObjectId` values are used so the data is repeatable and predictable across resets — and so
each record can date itself, since an ObjectId's leading bytes are a timestamp.

## Read next

- [Modules overview](./start.md) — the whole context map
