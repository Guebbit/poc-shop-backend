---
source: src/modules/orders/model.ts
source_sha256: a29bdfe2577ae3d9b3015a22d6d2641b8c2c8105d87556a5a84e0aa4e1b5f38d
context_sha256: 41078751edc1766407562644f058503c7d715e24fd2439027e1ec55756d18555
generated_at: 2026-12-14T13:21:43.926743+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/model.ts

## Purpose
Defines the Mongoose schema and TypeScript document types for orders. An order embeds a frozen snapshot of each product it was bought against, rather than referencing the live catalogue, so later product edits cannot rewrite purchase history. The file also holds the serialization transform that derives the wire-only totals (`totalItems`, `totalQuantity`, `totalPrice`), which are never stored.

## Key elements
- `FrozenOrderLineProduct`: `ProductSnapshot` without `taxClass`, plus the resolved numeric `taxRate` and an optional `preorder` flag. The flag is decided once at checkout. `rateType` stays on the snapshot.
- `OrderDocumentItem`: one embedded line. It holds the product snapshot, `quantity`, optional backorder fields (`backorderedQuantity`, `promisedAt`, `promiseDated`) and a `locale`. `title` and `description` were resolved into that `locale` at order creation and then frozen.
- `OrderReference`: `{ id, orderNumber, email }`, the shape other modules use when they list orders.
- `OrderDocument`: extends `Omit<Order, …>` and Mongoose `Document`. It overrides `userId`, `status`, `items` and the date fields (`deletedAt`, `payBy`, `paidAt`, `withdrawUntil`) as `Date`. Its own fields are:
  - `orderNumber`, `currency` and `termsVersion`
  - `piiClockStartedAt`
  - `moneyReceivedAt`
  - `conformityUntil` and `conformityExtendedAt`
  - the stamped `paymentStatus` and `returnStatus`
  - `fulfillment` (a `FulfillmentSummary`)
- `OrderModel`: the model type. Its definition is cut off in the visible content.
- The schema and `applyOrderTransform` are referenced by the header and imports, for example `orderLineProductSchema`, `orderItemSchema` and `applyOrderTransform`. Their implementations are not visible here.

## Relationships
- **Imports from persistence:**
  - `postal-address-paths` supplies address paths.
  - `revision-plugin` adds revision handling.
  - `serialize` provides `applySerialization`.
  - `money-field` provides `moneyPath` and `moneyPlugin`.
- **Imports from i18n:** `canonicalLocaleSetter` comes from `@infrastructure/i18n`, presumably for the item `locale` field. `locale-tag.ts` is also a graph neighbor.
- **Imports from other modules and domain code:**
  - `ProductSnapshot` comes from `@modules/products`.
  - `shopDayOf` comes from `@modules/shop`.
  - `./domain/totals`, `./domain/tax`, `./domain/timeline`, `./domain/fulfillment` and `./domain/projections` supply totals, tax breakdown, timeline, fulfillment and status-projection logic.
  - `./pii` supplies `decryptSerializedOrder`.
- **Comment references:** comments in this file mention `./services/snapshot` (`resolveSnapshotProducts`) and other order services that write or read these fields. Those services are not graph neighbors of this file.
- **Graph neighbors:** `checkout.ts` in cart, the delivery services (`act`, `actions`, `announce`, `deliver`, `ensure`, `found`, `fulfill`) and `scenarios/flows/backdate.ts` are related files in the dependency graph. The visible content does not show how they use this model.

## Notes
- Totals are derived at the single serialization point, so the contract can mark them required without storing them. `OrderDocument` omits them on purpose.
- The order snapshot uses its own `orderLineProductSchema`, not the catalogue `productSchema`. It has no `ref`, so `populate()` has nothing to resolve.
- Several fields are frozen at write time and never recomputed: `orderNumber`, `currency`, `termsVersion`, `withdrawUntil`, `conformityUntil` and each item's `locale`.
- `paidAt` is the proxy other modules read to infer whether an order has been invoiced. This avoids a dependency on `invoicing`. A listener failure is a documented gap.
- `userId` is optional by design. Walk-in orders and orders whose account was erased have none, because the invoice outlives the account.
- `moneyReceivedAt`, `conformityUntil` and `conformityExtendedAt` are internal. The wire does not carry them. `paymentStatus`, `returnStatus` and `fulfillment` are stored internally and the wire's versions are derived from them.
