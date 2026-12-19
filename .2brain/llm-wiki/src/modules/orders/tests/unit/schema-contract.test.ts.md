---
source: src/modules/orders/tests/unit/schema-contract.test.ts
source_sha256: b98bd54c7a0760529b5de199d99e37a2909dbdcaea1d6aacf6dc0781af4ca4ef
context_sha256: 49ab1f949bbe9dd3a5836eef4089d4f7f28f402ce31b1f30d7e914bfa634fb5a
generated_at: 2026-12-19T11:49:46.817450+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/unit/schema-contract.test.ts

## Purpose
A unit test that asserts the declarations of `orderSchema` directly, rather than saving documents. The integration test (`src/modules/users/tests/integration/model.test.ts`) only exercises valid documents, so it misses declaration defects such as a dropped `required`, a flipped `_id: false`, or a reversed index direction. This file catches those without needing a database (see `tests/support/schema.ts`).

## Key elements
Each `describe` block pins one part of the schema contract:
- **What an order must carry**
  - The required paths are exactly `currency`, `email`, `orderNumber` and `standardTaxRate`. The test compares the whole set, so an added `required` fails as well as a removed one.
  - `userId` is deliberately not required, because account erasure unsets it.
  - `userId` is an `ObjectId`, since a string would match nothing in an aggregation `$match`.
  - `notes`, `shippingMethod` and `deletedAt` stay optional.
  - `orderNumber` and `currency` are strings.
- **Status**
  - The enum equals `Object.values(OrderStatus)`.
  - The default is `OrderStatus.pending`.
- **Money**
  - `shippingCost` has no default.
  - A negative `shippingCost` (-1) is refused, and 0 is accepted.
- **Embedded snapshots**
  - `items` has `_id: false` and requires `quantity`.
  - The line item's `product` sub-schema has no indexes, and no order index mentions `items.`.
  - The product's `taxRate` is required with `min` 0 and `max` 1.
  - `shippingAddress` and `billingAddress` have `_id: false`. Both require `city`, `country`, `fullName`, `street` and `zip`, and `phone` is not required.
- **Indexes**
  - The schema declares exactly nine named indexes with explicit directions, including the compound `status+1, createdAt-1` and `userId+1, createdAt-1`.
  - Only `orders_orderNumber` is unique.
  - `orders_paidAt` and `orders_piiClockStartedAt` are sparse.
  - All other indexes carry no options.
- **Options**
  - `timestamps` is `true`.

## Relationships
- `src/modules/orders/model.ts`: provides `orderSchema`, the only subject under test.
- `src/types/index.ts`: provides the `OrderStatus` enum, used to check the status enum values and the default.
- `tests/support/schema.ts`: provides the schema-introspection helpers (imported as `@tests/schema`):
  - `requiredPaths`
  - `typeOf`
  - `enumOf`
  - `defaultOf`
  - `refuses`
  - `optionsOf`
  - `pathOptions`
  - `subSchema`
  - `indexSpecs`
  - `indexOptionSpecs`

## Notes
- Index specs are compared as strings, in the form `name: field+1, other-1`. Option specs use `unique=true`, `sparse=true` or `(none)`.
- Index names are asserted explicitly because Mongo identifies an index by name, and a rename would leave the old index in production.
- The `createdAt` direction matters because it serves "newest first" from the index instead of an in-memory sort.
- Comments in the file also point to `orderService.callerScope`, `orderTotal`'s `asMoney` and `openapi.yaml`. They are referenced only in comments, not imported.
- Two tests overlap on the `orderNumber` and `currency` requirements: the exact-set test and the "both strings" test.
