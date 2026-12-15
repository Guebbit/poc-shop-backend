---
source: src/modules/orders/domain/index.ts
source_sha256: a5af68cc473e51924925db5ebbd3da16cf07d3e53586ef3f898f90bb20f9f19d
context_sha256: 5224b357ea21f4820b88eab32e03d18299d31fd97f016ed395a7edac48ad0a91
generated_at: 2026-12-14T13:19:34.293500+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/index.ts

## Purpose
Barrel file for the orders module's domain layer. It re-exports the pure rules of the module (no Express, Mongoose or tier dependencies; the module doc says this is enforced by lint). Code that can be tested without a database belongs here. Queries, transactions, HTTP envelopes and translated copy do not. Consumers import from this entry point instead of reaching into individual files.

## Key elements
Re-exports only. No logic is defined in this file. The re-exports are grouped by sibling file:

- **`totals`**: `sumLineItems`, `orderTotal`.
- **`deletion`**: `hardDeletable`, `softDeletable`, type `DeletionCandidate`.
- **`purchase-hold`**: `AUTOMATIC_PURCHASE_HOLD_MAX_DAYS`, `activeHoldOf`, `countingSinceOf`, `hasPurchaseHoldToClear`, `purchaseHoldUntil`, and the types `ActivePurchaseHold` and `PurchaseHoldFacts`.
- **`own-order`**: `ownOrderFlag`, the audit flag of a money step on the caller's own order, read by the money modules.
- **`backorder`**: `owedLineOf`, type `OwedLine`.
- **`rules`**: `buyerIdOf`, `checkOrderLines`, `isBuyer`, `isShippedItem`, `isDigitalOnlyOrder`, type `ShippableLineCandidate`.
- **`lifecycle`**: the status and event machinery.
  - `ORDER_EVENTS` and `UNDELIVERABLE_EVENT`.
  - `canTransition`.
  - The named predicates `isPayable`, `canProcessOrder`, `isAwaitingGoods`, `canShip`, `canRecordArrival`, `hasShopStarted` and `paymentSettled`.
  - `statusesReachableFrom` and `statusesLeadingTo`.
  - `orderActionsFor`, `canOverrideTo` and `overridableTargetsFrom`.
  - Types `OrderActor`, `OrderEvent` and `OrderEventName`.
- **`tax`**: `orderTaxBreakdown` and `lineTaxFromRateTotals`, the VAT breakdown that an order's response and invoice both derive from its frozen lines. Types: `OrderTaxBreakdown`, `LineTaxBreakdown`, `TaxableLineItem`, `TaxRateSummary`.
- **`billing`**: `canCorrectBilling`, `isSameBillingAddress`.
- **`withdrawal`**: the right of withdrawal.
  - `canWithdraw`, `canCorrectAddress`, `isBeforeDispatch`, `isExcludedFromWithdrawal`.
  - Constants `WITHDRAWAL_REFUND_DAYS` and `WITHDRAWAL_SEND_BACK_DAYS`.
  - Date and clock helpers `conformityUntilFrom`, `repairedConformityUntil`, `deliveryClockFor`, `withdrawUntilFrom`, `withdrawalClosesAt`, `withdrawalRefundDueBy`, `withdrawalRefusalOf` and `withdrawalStartFor`.
  - Types `AddressCandidate`, `DeliveryClock`, `WithdrawalCandidate`, `WithdrawableLine`, `WithdrawalClockCandidate`.
- **`projections`**: `paymentStatusOf`, `returnStatusOf` and their inverse filters `paymentStatusFilter` and `returnStatusFilter`, which cover the payment and return state stamped beside `status`. Types: `StampedPaymentStatus`, `StampedReturnStatus`.
- **`fulfillment`**: what `delivery` reports about the goods, and what `orders` reads off it. Exports `NO_FULFILLMENT`, `fulfillmentStatusOf`, `fulfillmentStatusFilter`, `shipsAwaitedStock`, `settlementFor`, and types `FulfillmentSummary`, `FulfillmentFilter`, `SettlementMove`.
- **`status-traits`**: `ORDER_STATUS_TRAITS` and `statusesWhere`, with type `OrderStatusTraits`. The per-status meanings are declared once and are total over the contract's statuses.
- **`timeline`**: `TIMELINE_AUDIENCE`, `BUYER_VISIBLE_TYPES`, `isBuyerVisible`, and types `OrderTimelineEntryAudience`, `OrderTimelineType`, `TimelineEntryInput`. They define what the timeline may say and which audience each entry type is for.
- **`export`**: `ORDER_CSV_COLUMNS` and `toOrderCsvRow`, which turn one order into one row of the orders CSV. Types: `OrderCsvColumn`, `OrderCsvSource`.

## Relationships
- Aggregates the sibling domain files `totals`, `deletion`, `purchase-hold`, `own-order`, `backorder`, `rules`, `lifecycle`, `tax`, `billing`, `projections`, `fulfillment`, `status-traits`, `timeline` and `export`. It also re-exports `./withdrawal`.
- `src/modules/orders/controllers/get-order.ts` is a graph neighbor. This file doesn't show what it imports, so the page only records that it sits on the consuming side of this barrel.
- A comment says the money modules read `ownOrderFlag`. Sibling modules are meant to ask named lifecycle predicates and never list statuses or read the transition table themselves.

## Notes
- `./withdrawal` is re-exported here, but `withdrawal.ts` is not in the listed graph neighbors. Check that it exists when navigating.
- The lifecycle comment says `ORDER_EVENTS` is published for reading. Callers should use predicates such as `isPayable` and `canProcessOrder` instead of checking statuses.
- The file mixes `export type { ... }` with inline `type` modifiers (in `purchase-hold`). It uses both forms.
- The module doc links to `docs/understand/domain-layer.md#_1-the-folder` for the layer's conventions.
