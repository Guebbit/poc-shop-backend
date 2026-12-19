---
source: src/modules/orders/tests/integration/schema-contract.test.ts
source_sha256: 2ec55c05aaad6d9e9511bdda3b04f82457368e1695bbf270ddf343e4722b2496
context_sha256: 749d0c5d4603883dba456bcd3f5d8cb40c2550abd564d41f3d05a31b16b310f3
generated_at: 2026-12-19T11:48:55.537187+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/schema-contract.test.ts

## Purpose
Integration test of the order schema's declarations, meaning what the schema itself says rather than its transforms or behaviour. Sibling specs in the folder cover behaviour. This file covers defaults, per-field `required`, and `select: false` on credentials. It runs against a real Mongo, because these are Mongoose behaviours and a mock would only assert its own idea of what `default` means.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `makeOrderPayload()`: async helper that builds a complete, valid order payload.
  - It creates a user (`buyer@example.com`) and a product (`title: 'Bought'`, `price: '12.50'`).
  - It embeds `product.toObject()` as a snapshot in `items[0].product`. `taxClass` is replaced by `taxRate`, taken from `startingRate(taxClass ?? 'standard')`.
  - The payload uses currency `EUR`, order number `2026-000001`, `standardTaxRate`, and an item with `quantity: 2` and `locale: 'en'`.
- `describe('order schema')` has two tests:
  - Serialisation: `toJSON()` exposes `id` and omits `_id` and `__v`.
  - Snapshot stripping: the embedded product omits `onHand`, `reserved` and `available`, even though the live product document carries `onHand` and `reserved`.
- A trailing doc comment introduces cart `userId` uniqueness (one cart per user, so each mutation is a single upsert). No cart tests appear in the visible content.

## Relationships
- `orderRepository` (`../../repository`): used to `create` orders from the payload.
- `createProduct` (`products/tests/factories`): produces the live product that gets snapshotted.
- `createUser` (`users/tests/factories`): produces the buyer.
- `startingRate` (`tax-rules/tests/factories`): supplies the tax rates for the payload.
- `setupTestDb` (`tests/support/setup-test-db`, imported as `@tests/setup-test-db`): provides the real-Mongo test setup.

## Notes
- `items[].product` embeds `orderLineProductSchema`; it is not a reference. A bare ObjectId fails validation, because `title`, `price` and `taxRate` are required on the embedded copy.
- `onHand` and `reserved` are dropped on write because the embedded schema declares no path for them. The test passes the full live product on purpose, so it proves the schema drops them rather than relying on nobody setting them.
- The payload mirrors what `freezeOrderLines` does when it swaps `taxClass` for `taxRate`.
