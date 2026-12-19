---
source: src/modules/orders/model.ts
generated_at: 2026-12-19T11:42:39.414300+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/model.ts

## Purpose
Defines the order Mongoose schema and its TypeScript document types, along with the serialization transform that derives wire-only totals. An order embeds a frozen snapshot of each product bought, so later catalogue edits cannot rewrite purchase history. The embedded `title` and `description` are resolved into the buyer's language at order creation, and each item records that `locale`.

## Key elements
- `FrozenOrderLineProduct`: `ProductSnapshot` without `taxClass`, plus the resolved numeric `taxRate` and an optional stored `preorder` flag. It keeps `rateType`, which has no resolved numeric form.
- `OrderDocumentItem`: one line in an order. It holds the embedded `product` snapshot (no `ref`, never populated), `quantity`, optional backorder fields (`backorderedQuantity`, `promisedAt`, `promiseDated`), and the frozen `locale`.
- `OrderReference`: a small `{ id, orderNumber, email }` shape for lists composed by other modules.
- `OrderDocument`: the Mongoose document interface. It extends the generated `Order` type minus several fields and adds the stored fields below.
  - `userId` is optional, because walk-in or erased-account orders have no account.
  - Identity and frozen-at-creation fields: `orderNumber`, `currency`, `standardTaxRate`, `termsVersion`.
  - Lifecycle timestamps: `payBy`, `paidAt`, `withdrawUntil`, `conformityUntil`, `conformityExtendedAt`, `moneyReceivedAt`, `piiClockStartedAt`, `deletedAt`.
  - Stamped statuses: `paymentStatus` and `returnStatus`.
  - `fulfillment`, a `FulfillmentSummary`.
- `totalItems`, `totalQuantity` and `totalPrice` are omitted from `OrderDocument`. They are not stored, and `applyOrderTransform` derives them at serialization time.
- The imports show the schema also relies on `postalAddressPaths`, `revisionPlugin`, `moneyPath`/`moneyPlugin`, `canonicalLocaleSetter`, `applySerialization`, the totals and tax helpers, `shopDayOf`, `decryptSerializedOrder`, and the payment, return and fulfillment status projections. The rest of the file was not visible, so the exact schema wiring is not documented here.

## Relationships
- **Persistence helpers** (`@infrastructure/persistence/*`):
  - `postal-address-paths.ts` and `money-field.ts` supply the address and money schema paths and the money plugin.
  - `revision-plugin.ts` supplies the revision plugin.
  - `serialize.ts` supplies `applySerialization`.
- **I18n** (`@infrastructure/i18n`): `canonicalLocaleSetter` is imported, and the `locale-tag.ts` neighbor is related. The `locale` field is frozen per item.
- **Domain helpers** (`./domain/*`, `./pii`): line-item totals, tax breakdown, fulfillment summary and status projections, and order PII decryption.
- **Products and shop** (`@modules/products`, `@modules/shop`): `ProductSnapshot` is the base for the frozen line product, and `shopDayOf` is imported.
- **Cart** (`src/modules/cart/services/checkout.ts`): a graph neighbor. The doc comments describe orders being created at checkout.
- **Delivery services** (`act`, `actions`, `announce`, `deliver`, `ensure`, `found`, `fulfill` under `src/modules/delivery/services/`): neighbors that depend on this model. The `fulfillment` field is described as written by `delivery` through `services/fulfillment.ts` within the orders module, which is not itself a listed neighbor.
- **`scenarios/flows/backdate.ts`**: a graph neighbor. The visible content shows no direct interaction with it.

## Notes
- Totals are never persisted. Use the serialized output for `totalItems`, `totalQuantity` and `totalPrice`.
- Order lines freeze the resolved `taxRate`, not the `taxClass`. Reading an old order must not re-resolve text or rates against current state.
- `orderNumber` is assigned once by `allocateOrderNumber`. It is a receipt number, not a tax invoice number.
- `currency`, `termsVersion`, `withdrawUntil` and `conformityUntil` are frozen and never recomputed.
- `paidAt` is set in the same conditional write as the move to `paid`. Other modules use it as a proxy for "was invoiced" instead of importing `invoicing`.
- `paymentStatus` and `returnStatus` are stamped by `payments` and `returns`. `paid` and `unpaid` are derived from `paidAt` on read.
- `moneyReceivedAt`, `conformityUntil`, `conformityExtendedAt` and `standardTaxRate` are internal and never on the wire.
- A missing `userId` is intentional for erased accounts and walk-in orders, not a dangling reference bug.
- Further background is in `docs/modules/orders.md#the-story`.
