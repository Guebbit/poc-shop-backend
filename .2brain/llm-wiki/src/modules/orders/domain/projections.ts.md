---
source: src/modules/orders/domain/projections.ts
source_sha256: db184f53c5df3be63b5820d814e4347e2c08bf79d49a4fa8186a5697d2203f0b
context_sha256: f75bd36178b2bc9468dfb099690a0cccbbe43ed2a5e8dbac6e675e529ea9d0d3
generated_at: 2026-12-19T11:41:08.360676+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/projections.ts

## Purpose
Maps the statuses that sit beside an order's own `status`: Shopify-style `financial_status` (`OrderPaymentStatus`) and `returnStatus` (`OrderReturnStatus`). The `orders` module can't import `payments` or `returns`, so it can't derive these on read. Instead, the owning modules stamp refund and return states onto the order through this module's service door, and this file turns those stored stamps into public status values (and back into DB filters). The file is pure, with no I/O. `fulfillment_status` is handled separately in `./fulfillment`.

## Key elements
- `STAMPED_PAYMENT_STATUSES` / `StampedPaymentStatus`: the refund states `payments` may stamp (`partially_refunded`, `refunded`). `unpaid` and `paid` are derived, never stored.
- `STAMPED_RETURN_STATUSES` / `StampedReturnStatus`: the return states `returns` may stamp (`requested`, `in_progress`, `partially_returned`, `returned`). `none` is never stored.
- `paymentStatusOf(stamped, paidAt)`: returns the stamped refund state if present. Otherwise it returns `'paid'` when `paidAt` is set and `'unpaid'` when it isn't.
- `returnStatusOf(stamped)`: returns the stamp, or `'none'` if there isn't one.
- `paymentStatusFilter(status)`: the inverse of `paymentStatusOf`, returning a Mongo filter.
  - `paid` gives `{ paymentStatus: null, paidAt: { $ne: null } }`.
  - `unpaid` gives `{ paymentStatus: null, paidAt: null }`.
  - Any other value gives `{ paymentStatus: status }`.
- `returnStatusFilter(status)`: the inverse of `returnStatusOf`. `none` gives `{ returnStatus: null }`, and any other value gives `{ returnStatus: status }`.

## Relationships
- Imports `OrderPaymentStatus` and `OrderReturnStatus` from `@types` (`src/types/index.ts`).
- The `paymentStatus`, `paidAt` and `returnStatus` field names in the filters are stored order fields. `src/modules/orders/model.ts` and `src/modules/orders/repository.ts` are graph neighbors, but this file doesn't import them and their contents aren't visible here.
- `src/modules/orders/domain/index.ts`, `src/modules/orders/services/status.ts` and `src/modules/orders/tests/unit/projections.test.ts` are also graph neighbors. Their contents aren't visible here. The module doc says stamps arrive through the orders service door, and the tests presumably cover the mappings.

## Notes
- Filters and derivation must stay in sync. The `paymentStatus` filter relies on the absence (`null`) of the stamp to mean `paid`/`unpaid`.
- The status filters return `Record<string, unknown>` Mongo filters, so they are not type-checked against the order schema.
