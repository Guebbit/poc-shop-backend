---
source: src/modules/orders/domain/tax.ts
source_sha256: 942d5e8aeb9c78115727af11823ed7d440e24ac93333750e59a4014fde456be6
context_sha256: d0b047af6bb12edd98d6fdbda847573da1229a27335f72386e28942700dbe7e5
generated_at: 2026-12-19T11:41:19.559027+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/tax.ts

## Purpose
VAT arithmetic for an order. It derives the tax and net amounts from FROZEN prices and rates at serialization time, the same way `totals.ts` derives `totalPrice`. Nothing is stored, and nothing is re-resolved against a product's current tax class, so a later config rate change cannot restate a past order.

## Key elements
- `TaxableLineItem`: the minimal line shape needed. It has `quantity` and a `product` with `price`, `taxRate` and `requiresShipping`. All fields are `unknown` because they come from raw aggregate output.
- `LineTaxBreakdown`: per-line `taxAmount`, `netAmount` and `grossAmount` as decimal strings. Gross is computed from the `Money` values before rounding, not from the rounded decimals.
- `TaxRateSummary`: one rate's `rate`, `netAmount`, `taxAmount` and `grossAmount`. Goods and shipping are combined.
- `OrderTaxBreakdown`: the result of `orderTaxBreakdown`. It contains:
  - `lines`, in the same order and length as the input items.
  - `netTotal` (goods only) and `taxTotal` (goods plus shipping tax).
  - `shippingNetAmount` and `shippingTaxAmount`.
  - `taxSummary`, one row per distinct rate, sorted ascending. It reconciles with the totals and with the order's `totalPrice`.
  - `shippingByRate`, shipping's own slice per rate, which lets an invoice print shipping as a separate row. Rates with no shipping apportioned are omitted.
- `OrderTaxInput`: the input to `orderTaxBreakdown`. It has `items`, an optional frozen `shippingCost`, an optional frozen `standardRate`, and `currency`.
- `orderTaxBreakdown(input)`: the main export. It computes every VAT figure for an order's response and invoice.
  - Shipping weights are each shipped line's gross value, and non-shipped lines get zero (`isShippedItem`).
  - Shipping cost is apportioned across those weights with `apportion`.
  - Shipping that lands on no shipped line is treated as a service of its own, taxed at `standardRate`.
- `lineTaxFromRateTotals(items, currency, goodsTaxByRate)`: re-derives per-line VAT for an issued document whose per-rate goods VAT is already frozen. For each line, net plus tax equals gross.
- Internal helpers:
  - `extractTax` computes `gross × rate / (1 + rate)`. It returns `NO_MONEY` when the rate is 0 or negative, and rounding happens in `scaleMoneyByRate` (half-up to the minor unit).
  - `frozenRate` coerces `product.taxRate` to a number and defaults to 0 if it isn't finite.
  - `groupByRate` groups goods and shipping gross by rate and extracts each rate's VAT once. It then splits that VAT between goods and shipping with `apportion`.
  - `allocateLineTax` spreads a rate's goods VAT over its lines pro-rata by gross, so line taxes sum exactly to the rate's figure.

## Relationships
- `src/domain-primitives/money.ts`: provides all the money arithmetic used here (`addMoney`, `subtractMoney`, `apportion`, `scaleMoneyByRate`, `toMinorUnits`, `toDecimalString`, `Money`, `NO_MONEY`).
- `src/modules/orders/domain/rules.ts`: `isShippedItem` decides which lines carry shipping weight.
- `src/modules/orders/domain/totals.ts`: `lineGross` supplies each line's gross amount. This file's derivation mirrors the `totalPrice` derivation there.
- `src/modules/orders/model.ts`: its `applyOrderTax` copies tax figures onto serialized order items. It does not copy `grossAmount` or `shippingByRate`.
- `src/modules/invoicing/emails.ts`: per the doc comments, the invoice email reads `grossAmount` and the shipping detail straight off the breakdown.
- `src/modules/invoicing/services/credit-breakdown.ts`: a graph neighbor, presumably a consumer of this file. The visible content doesn't show how it uses it.
- `src/modules/orders/domain/index.ts`: a graph neighbor that likely re-exports this module.
- `src/modules/orders/tests/unit/tax.test.ts`: unit tests for this file.

## Notes
- VAT is rounded once per rate over goods and shipping together (the file cites EN 16931 BR-CO-17). It is never a sum of per-line rounded amounts. The result is then split by `apportion`, so the parts always sum exactly.
- Prices are gross (VAT-inclusive), so tax is extracted from the price and never added on top.
- Shipping has no rate of its own. It is taxed at each line's own rate, except for the `standardRate` fallback above.
- `taxTotal` includes shipping tax, but `netTotal` excludes shipping net. Add `shippingNetAmount` to reconcile with `taxSummary`.
