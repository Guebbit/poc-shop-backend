---
source: src/modules/orders/factories.ts
source_sha256: b9a4fe1a3a903d129e5baa728c096cd36485e296891f871fbbc3081e20dda5df
context_sha256: ca286dccafd1d6267c54085e72fe8c7765fb6c3d49d3ecd322a451490de1e044
generated_at: 2026-12-19T11:42:15.498206+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/factories.ts

## Purpose
Test-fixture builder for order rows. `makeOrder` turns a caller's partial overrides (shaped like the generated contract `Order`) into a document ready for `orderRepository.create`. Order items embed a product snapshot as a value (no `ref`), so the builder takes the snapshot as data rather than an id.

## Key elements
- **`makeOrder(overrides?)`**: builds an `OrderFixture`.
  - It gets identity and timestamps from `identityOf`.
  - It converts `userId` to an `ObjectId`.
  - It defaults `email` to `test@example.com`, `currency` to `shopCurrency()`, and `orderNumber` to a generated one.
  - It maps `items` to snapshot lines, with `locale` defaulting to `getDefaultLocale()`.
  - It passes every other column through `stripUndefined`, so unstated fields stay absent.
- **`OrderOverrides`**: the type of what callers may pin, derived from `OverridesFor<Order>`.
  - It drops `totalItems`, `totalQuantity` and `totalPrice`, because they are derived at serialization and never stored.
  - It replaces `items` with `OrderLineInput[]`.
  - It adds `userId` and `standardTaxRate`.
  - It keeps `status`, which is stored.
- **`OrderLineInput`**: an `OrderItem` without `current`, `taxAmount` and `netAmount` (all derived at serialization). Its `locale` is optional and its `product` is an `OrderSnapshotInput`.
- **`OrderSnapshotInput`**: a `Product` override with `id`, `title` and `price` required. It adds `preorder` and a resolved decimal `taxRate`, and it replaces `taxClass`.
- **`OrderFixture`**: `Partial<OrderDocument>` with a required `_id`.
- **`toSnapshot`** (internal): maps the product id to `_id` and ISO dates to `Date`s, and builds a `FrozenOrderLineProduct`.
- **`nextOrderNumber`** (internal): returns `1999-NNNNNN` from a module-level counter.

## Relationships
- `@infrastructure/persistence/factories` supplies `identityOf`, `toDate` and `OverridesFor`.
- `@infrastructure/object-guards` supplies `stripUndefined`.
- `@infrastructure/i18n` supplies `getDefaultLocale` for the default line locale.
- `@modules/shop` supplies `shopCurrency` for the default currency.
- `./model` supplies the `OrderDocument` and `FrozenOrderLineProduct` types.
- `@types` supplies `Order`, `OrderItem`, `Product` and `Id`.
- Sibling test files (`src/modules/orders/tests/factories.ts`, `src/modules/orders/tests/unit/factories.test.ts`) are in the same area. The delivery fulfillment tests are also graph neighbors. This file's content doesn't show how they use it.

## Notes
- **Snapshots:** the snapshot carries no `onHand`, `reserved` or `deletedAt`. A catalogue soft-delete or stock count doesn't affect an order already placed. `createdAt` and `updatedAt` are copied from the catalogue row. Otherwise subdocument timestamps would be dated to when the order was placed.
- **Tax rate:** the snapshot freezes the resolved `taxRate`, not the tax class.
- **Status:** `status` is passed through without a default. The model's own default (`pending`) applies.
- **Shipping columns:** `shippingMethod`, `shippingCost` and the other shipping columns are never defaulted. This keeps "not chosen" distinct from "free" (`pickup`, priced 0).
- **`orderNumber`:** defaults use year 1999 so they can't collide with real orders on the unique index. The counter is module-level, so numbers are unique per process and never reset.
- **`stripUndefined`:** accepting a column without writing it would type-check and silently drop data, so every accepted column is written.
