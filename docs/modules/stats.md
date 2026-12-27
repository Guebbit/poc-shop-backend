---
type: concept
audience: [developer]
---

# stats

Sales numbers, read on demand from the modules that own them.

::: tip At a glance
**Owns** — nothing stored. No collection, no cache: every figure is read on demand.
**Depends on** — [`invoicing`](./invoicing.md) (every money figure), [`orders`](./orders.md)
(counts, units, products, customers, the open pipeline), [`payments`](./payments.md) (the mix) and
[`returns`](./returns.md) (units that came back) and [`shop`](./shop.md) (the zone and currency the numbers are counted in).
**Breaks if you change** — a frozen field on an invoice, a credit note, a debit note or an order line
(`netTotal`, `shippingNetAmount`, `items.product.price`, `categories`): the formulas below read
them by name.
:::

## Its neighbourhood

<!-- module-graph:stats:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    stats["stats<br/><i>this module</i>"]
    invoicing["invoicing"]
    orders["orders"]
    payments["payments"]
    returns["returns"]
    shop["shop"]

    stats --> invoicing
    stats --> orders
    stats --> payments
    stats --> returns
    stats --> shop

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class orders core;
    class invoicing,payments,returns,shop supporting;
    class stats centre;
```

<!-- module-graph:stats:end -->

## Who can do what

Every rule this module declares and who holds it, role by role. The rule is what a route guard asks for; the set is what a role lists.

<!-- permissions:start -->

| Rule         | Set            | `guest` | `unverified` | `customer` | `manager` | `warehouse` | `support` | `editor` | `moderator` | `admin` | `operator` | Credential | What it lets them do                                                                    |
| ------------ | -------------- | ------- | ------------ | ---------- | --------- | ----------- | --------- | -------- | ----------- | ------- | ---------- | ---------- | --------------------------------------------------------------------------------------- |
| `read:Stats` | `StatsDisplay` | —       | —            | —          | ✅        | —           | —         | —        | —           | ✅      | —          | ✅         | Read the shop's sales numbers — revenue, orders, products, customers, the payments mix. |

✅ held · `own` only the caller’s own rows · ⚡c / ⚡s needs a freshly proved session (critical / sensitive) ·
Credential: ✅ when an API key or a personal token can hold the rule, ✅ not `kind` when that kind cannot, — when none can (a tier without a credential module makes none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.generated.yaml`, asked of the
evaluator — [Authorization](../understand/authorization.md) explains the model.

<!-- permissions:end -->

## The story

The staff dashboard needs sales numbers: how much, how many, which products, who bought. Each owner
module already holds the rows those numbers are made of, so this module stores nothing. It asks each
owner for a grouped answer (a few hundred rows at most) and merges the answers by key.

```mermaid
flowchart LR
    D[Dashboard] --> S[stats]
    S -->|money, refunded units,<br/>product and category refunds| I[invoicing]
    S -->|orders, units, products,<br/>customers, pipeline| O[orders]
    S -->|method mix| P[payments]
    S -->|return rate| R[returns]
```

Why not a precomputed table (WooCommerce, Magento): the one benefit of one, frozen and dated money
rows, `invoicing` already has. A table would add a backfill, drift and replays for nothing more, and
an on-read composer never has to be told to refresh. Why not a single owner doing it all: `orders`
may not import its siblings, and the money is not on the order at all.

**The money comes from `invoicing`, not from `orders` and `payments`.** An order stores no total, its
prices include VAT, and a refund in `payments` is one gross amount with no VAT or shipping split. An
invoice and a credit note carry exactly the split a net figure needs.

## Definitions

Shopify's metric names; the sale date and "paid orders only" are WooCommerce's default
(`date_paid`). Shopify counts an order when placed, unpaid included, which would be wrong here: an
unpaid transfer that lapses has no reversal to offset it. Prices include VAT, so every "net" figure
is the amount with VAT taken out.

| Metric                   | Definition                                                                                                 | Source                                                                                                       |
| ------------------------ | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Orders                   | orders paid in the period                                                                                  | `orders`, by `paidAt`                                                                                        |
| Gross sales              | goods net of VAT on invoices and debit notes issued in the period, before shipping, discounts, reversals   | invoices and debit notes: `netTotal` (goods only; shipping's net is stored beside it as `shippingNetAmount`) |
| Discounts                | none exist yet; kept in the formula at 0                                                                   | none                                                                                                         |
| Reversals                | goods net of VAT on credit notes issued in the period                                                      | credit notes, same formula                                                                                   |
| Net sales                | gross minus discounts minus reversals                                                                      | computed                                                                                                     |
| Shipping                 | shipping net charged minus refunded                                                                        | `shippingNetAmount`                                                                                          |
| Taxes                    | VAT charged minus VAT refunded                                                                             | `taxTotal`                                                                                                   |
| Total sales              | net sales plus shipping plus taxes                                                                         | computed                                                                                                     |
| Refunds                  | credit notes issued in the period, VAT included                                                            | `grandTotal`                                                                                                 |
| Average order value      | (gross minus discounts) divided by orders                                                                  | computed                                                                                                     |
| Units                    | ordered, refunded, net; refunded units are the units on credit documents, less those a debit note put back | order lines; credit-note and debit-note lines                                                                |
| Top products, categories | net sales from the frozen line price and rate, less the credit documents' net (debit notes put it back)    | order lines; credit-note and debit-note lines                                                                |
| Payments mix             | payments that took money, by method and provider                                                           | `payments`                                                                                                   |
| Cancellation rate        | orders placed in the period that ended cancelled, lost-and-refunded ones too (a cohort)                    | `orders`, by `createdAt`                                                                                     |
| Return rate              | units received back divided by units ordered                                                               | `returns`, `orders`                                                                                          |
| Customers                | accounts that paid in the period; new = first paid order falls in it                                       | `orders`, by `userId`                                                                                        |
| Pipeline                 | transfers awaiting money (count, amount, nearest `payBy`), paid orders not shipped                         | `orders`, a snapshot                                                                                         |

Money is grouped by currency and never converted. Every figure leaves as a decimal string at that currency's places (`toDecimalString`), computed averages included; only the rates stay numbers. One deployment has one currency
(`NODE_DEFAULT_CURRENCY`), so a second group appears only after a config change. Money is stored as
Decimal128, so Mongo's plain `$sum` is exact; one conversion to minor units per currency follows in
code (`domain-primitives/money.ts#toMinorUnits`, reading the sum as text). See
[Money at rest](../understand/tactical-ddd-money.md#at-rest-decimal128).

## Dates and the time zone

```mermaid
flowchart TD
    Q["from, to: shop-local days"] --> R[range rules]
    R -->|"at most 731 days, 400 buckets"| W["window: local midnights as instants"]
    W --> M["Mongo $dateTrunc, timezone = NODE_SHOP_TIMEZONE"]
    M --> F["fill empty buckets in code"]
```

| Question         | Rule                                                                                                                                                                              |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A sale's date    | `paidAt`, written in one place (`orders` `markPaid`), reached by card, sync, webhook and offline                                                                                  |
| Money's date     | the document's `issuedAt`: an invoice carries the day the money arrived (`receivedAt`: a card's capture time, or the day staff recorded for a transfer), a credit note its refund |
| A refund's date  | its credit note's `issuedAt`                                                                                                                                                      |
| The payments mix | a payment's own `createdAt`, for payments that took money — not `paidAt`                                                                                                          |
| Whose days       | the shop's: `NODE_SHOP_TIMEZONE`, a named IANA zone (a fixed offset is refused, since it ignores summer time)                                                                     |
| Week             | starts Monday                                                                                                                                                                     |
| `from`, `to`     | shop-local calendar days, both inclusive, as `YYYY-MM-DD`                                                                                                                         |
| Bounds           | at most 731 days and 400 buckets, else 422; every period answer carries both as `limits`, so a form never keeps a copy                                                            |

Bucket edges and window bounds both come from the same zone: `$dateTrunc` cuts buckets with Mongo's
own tz database, and the bounds use `Intl` through `zonedStartOfDay`. A test on the real binary
passes a real zone name through `$dateTrunc` so the two cannot silently disagree.

## Known limits

- **Partial credit notes fold shipping into goods**, so the shipping line is exact for full refunds
  only.
- **A cancellation has no date of its own**, but every settled refund gets a credit document, and
  refunded units count from it on the day it was issued. The cancellation rate is a cohort instead.
- **A refund with no product (goodwill) is in no product or category row**, so those rows may not
  add up to the headline reversals. A full refund copies the invoice's lines with their products, so it counts as units:
  the label is "refunded units", not "returns". A correction's cancelling note and its replacement invoice are left out.
- **A reversed credit note gives its units and money back in the period it was reversed**, dated by the debit note, so
  refunded units can be below 0 there, as the money totals can.
- **A product in two categories counts in both**, so category rows do not add up to the total
  (WooCommerce's documented rule).
- **Deleted orders**: the money stays (the invoice stays, which is right for accounting); counts and
  product tables lose them.
- **Customers by account only.** Never by email: every anonymised order carries one placeholder
  address, so all erased accounts would merge into one "returning" customer.
- **Not built:** median hours from paid to first shipment (needs `delivery`, which this module does
  not depend on), preorders waiting (needs preorders), payment failure rate (a declined payment is
  re-confirmed in place, so only an in-memory counter remembers attempts).

## Stamp duty by quarter {#stamp-duty}

`GET /stats/stamp-duty?year=YYYY` (`read:Stats`, never cached) answers the year's four quarters of the shop's calendar, each with two figures: **via SdI**
(the stamps frozen on documents the e-invoice network accepted, a credit note's and a debit note's own stamps added: what the tax agency asks the shop to pay each quarter)
and **frozen, not sent** (every other frozen stamp: unsent, pending or rejected documents). A stamp is never part of the buyer's total. The owner's
note on what the stamp is, when it applies and that the shop pays it by F24 each quarter is [LEGAL TEXT NEEDED: the stamp-duty notice, EN + IT. Who writes it: the shop's accountant. Lorem ipsum dolor sit amet, consectetur adipiscing elit.]
The page in the app is `StatsStampDuty`; [the documents](./invoicing.md#stamp-duty) say how a stamp is frozen.

## Caching

None. The shared `setCache` keys on a guest caller and sends `Cache-Control: public`, so reusing it
would put sales data in a shared cache. Responses are `private`. A service-level cache is a
production follow-up if a query turns out slow.

## Access

One key, `read:Stats`, held by `admin` (and `system` through the YAML alias) and `manager`. A
session, an API key or a personal token holding it reads the same numbers.

## Its report period

`GET /stats/*` takes `from` / `to`: a report period in calendar days, both required. It is the one pair of date filters that is not a per-field `<field>From` / `<field>To` ([Write methods: date filters](../understand/write-methods.md#date-filters)).

## Read next

- [invoicing](./invoicing.md), [orders](./orders.md), [payments](./payments.md),
  [returns](./returns.md)
