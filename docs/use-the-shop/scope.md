---
type: concept
audience: [staff, owner]
---

# What this demo models

**One place to check "does it do X".** Three buckets: built today, coming later, and deliberately
never.

```mermaid
flowchart LR
    A["Built today"] --> B["On the roadmap"] --> C["Out of scope"]

    classDef done fill:#ccfbf1,stroke:#0f766e,color:#111827;
    classDef next fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef never fill:#fee2e2,stroke:#dc2626,color:#111827;
    class A done;
    class B next;
    class C never;
```

New here? Start at [the overview](./start.md).

## Built today

- **One shop, one organisation, one country's VAT.** This isn't a marketplace or a multi-tenant
  platform — it's the shop a single business runs.
- **Three shipping methods** (standard, express and pickup), each at a flat rate. No live carrier rates. An order can ship in several shipments, so partial shipments exist.
- **Every order placed at checkout belongs to a signed-in account.** Guest checkout is not offered. A
  manager or an admin can also make an order for a buyer with no account, such as
  [a counter sale](./manager.md#counter-sale).
- **No coupons, no discounts.** A price is the price.
- **A card dispute (chargeback) is shown, not fought.** The shop receives it from the payment
  provider, shows it with its deadline, alerts staff and stops refunds while it is open. You answer it
  in the provider's own dashboard: the shop sends no evidence for you.
- **No partial payments.** An order is paid in full, in one attempt, or it isn't paid.
- **A placed order keeps its products, quantities and prices.** Staff can correct its email, the
  shipping address of what has not left yet, the billing address and a line's VAT category; the
  buyer cannot edit it. An address correction shows in the order's history to staff only.
- **A real invoice and credit-note lifecycle**, minted only once an order
  is paid and immutable from that moment, numbered in its own series — separate from the honest
  order-confirmation receipt every order gets at checkout.
- **Ship-to addresses beyond the seller's own country**, restricted to a configured list
  rather than free text.
- **Digital goods that are never physically shipped**: shipping cost and the free-shipping
  threshold exclude them, and a digital-only order is completed through its own staff action
  instead of a fake parcel.

## On the roadmap

Decided, or partly built, but not the whole story yet:

- **Product variants.** A single SKU per product today; size/colour variants are a planned
  extension, not a redesign.
- **Digital downloads.** A digital product skips shipping today, but there is no file behind it: a
  paid order does not yet hand the buyer a download (an access-controlled file, delivered once the
  payment settles).
- **A consent step for digital content.** Returns, partial refunds, the EU withdrawal button and
  the per-product exclusions are built (see [returns](../modules/returns.md)); what is left is the
  checkout acknowledgement that ends the withdrawal right once a download starts.
- **Discounts and coupons**, once returns and the invoice lifecycle are settled — a discount has to
  net out of the same VAT breakdown both of those already touch.
- **Guest checkout**, and editing the products of an order after it is placed.
- **Gift cards and store credit**, authorise-then-capture payments, compare-at ("was/now") pricing, a category tree, and product bundles — real shop
  features, not built yet.

## Genuinely out of scope

Not "not yet" — these would change what kind of shop this is, and aren't planned:

- Multiple currencies, price lists or regions, or running more than one shop from one deployment.
- A marketplace with several sellers, or B2B-specific VAT handling (reverse charge, VIES checks).
  The EU-wide threshold of EUR 10 000 for digital sales to other EU countries is counted and pauses those sales at the shop's stop mark; what then counts, if the shop ships abroad, is [LEGAL TEXT NEEDED: what counts toward the threshold when ship-to widens. Who writes it: the shop's accountant. Lorem ipsum dolor sit amet, consectetur adipiscing elit.]
- More than one warehouse.
- Subscriptions or recurring billing.
- Sending evidence for a chargeback from the shop itself: that is done in the provider's dashboard.
- Country-specific e-invoicing formats (Italy's SdI, the EU's Peppol network) — the
  shop makes a PDF invoice and has a slot, a send and a status check for one of these to plug into, not the plug itself.

Every one of these is a real, well-understood shop feature — they're absent because this is a
_demonstration_ of the patterns underneath a shop, not a bid to be every kind of shop at once.

## Read next

- [Before you sell for real](./before-you-sell.md): the legal and tax work no software does for you.
- [The overview](./start.md): back to the whole shop on one picture.
