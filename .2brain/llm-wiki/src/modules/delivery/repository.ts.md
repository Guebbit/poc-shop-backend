---
source: src/modules/delivery/repository.ts
source_sha256: 0df7f8e1fd99494e0510fd8cbc3688b3a7535182989a2ea193e92dcc0157c6a1
context_sha256: 1b8d7f79fd6bc5ef65c6aa648db6e73db0165d39b5da2e22daffed8f05a1b912
generated_at: 2026-12-14T12:31:24.090054+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/repository.ts

## Purpose
Persistence layer for the delivery module's two collections (fulfillment orders and shipments). It provides the conditional writes that every delivery "act" goes through, plus the board and summary reads. Return types are written out explicitly because Mongoose's generics are too large for TypeScript to infer at an export boundary (TS7056).

## Key elements
- **`BoardFilters`**: the preorder board's filter shape. Fields are `cause`, `state`, `productId`, `late`, `dueWithin` (days), and `orderIds` (limits results to the orders a caller may read).
- **`ProductSummaryRow`**: one product's preorder unit counts: `paid`, `waiting`, `allocated`, `shipped`, `canceled` and `late`, plus `title` and `firstAgreedAt`.
- **`stateCondition`** (private): maps a `PreorderFulfillmentState` to a Mongo filter.
  - `waiting` is `on_hold` with `awaiting_stock`.
  - `allocated` is `open`, `in_progress`, or `on_hold` for any other reason.
  - `shipped` is `closed`.
  - `canceled` is `canceled`.
- **`boardWhere`** (private): builds the board query by ANDing every supplied filter. `late` means an active status with `expectedAt` before `now`. `dueWithin` means awaiting stock with `expectedAt` between `now` and `now + dueWithin * DAY_MS`.
- **`FulfillmentOrderPatch`**: the fields an act may change, plus an `unset` list of fields to remove.
- **`fulfillmentOrderRepository`**: the generic `createRepository` CRUD surface (using `applyFulfillmentOrderTransform`) plus these methods:
  - `findByOrderId`: reads one order's fulfillment orders sorted by `number`, optionally inside a session.
  - `findByOrderIds`: reads the fulfillment orders for many orders in a single query.
  - `findInSession`: reads one fulfillment order inside a transaction.
  - `insertIfAbsent`: an upsert keyed on `{ orderId, number }` using `$setOnInsert`. It returns `true` only if this call created the document, so a retried listener changes nothing.
  - `claim`: optimistic-concurrency write. It matches on `{ _id, revision }`, applies `$set`, optional `$unset`, and `$inc` on `revision`, and returns the updated document. It returns `null` if the revision has moved.
  - `scrubHoldNotesBefore(cutoff)`: returns a count.
  - `findWaitingForProduct(productId, cause)`: finds fulfillment orders still waiting for stock that hold the product. It relies on the `status + holdReason + lines.productId` index.
  - `findDatePassed(now)`.
  - `searchBoard(filters, now, page)`: returns `{ items, totalItems }`.
  - `summarizeProducts(filters, now, page)`: returns `ProductSummaryRow` items and `totalItems`.
- The imports also bring in `shipmentModel`, `applyShipmentTransform`, `ShipmentDocument`, `shipmentLifecycle`, `ShipmentLostReason`, and the re-encryption and conditional-status helpers. The visible portion of the file does not show how these are used.

## Relationships
- **`./model`**: supplies `fulfillmentOrderModel`, `shipmentModel`, their document types, and the `apply*Transform` functions.
- **`@infrastructure/persistence/create-repository`**: supplies `createRepository`, `toObjectId`, and the `Repository` and `Wire` types that the exported repository is built on.
- **`@infrastructure/persistence/conditional-status`**: imported as `conditionalStatus` (`updateStatusIfIn`).
- **`@infrastructure/security/reencrypt`**: imported for `reencryptOf` and its spec and report types.
- **`./domain`** (including `lifecycle` and `fulfillment`): supplies `DUE_NOTICE_LEAD_MS`, `shipmentLifecycle`, `FulfillmentOrderDraft` and `WaitCause`. The `stateCondition` filter must be kept in step with `boardStateOf` in `./domain`.
- **`@domain-primitives/time`**: supplies `DAY_MS` for the `dueWithin` window.
- **`services/*`** (`act`, `board`, `cancel-remainder`, `cut`, `deliver`, `digest`) and **`presenter`**: they are graph neighbors, so they presumably consume this repository. The visible portion of the file does not show the calls.

## Notes
- `stateCondition` and `boardStateOf` are synchronized by hand. The preorder board's integration suite checks that they agree.
- A preorder wait created before backorder existed has no `cause`, so the `preorder` filter uses `cause: { $ne: 'backorder' }` together with `agreedAt` existing.
- `claim` and `insertIfAbsent` take a `ClientSession`, so they are meant to run inside an act's transaction.
- `claim` keeps two acts racing the same remainder from both landing: the loser gets `null`.
