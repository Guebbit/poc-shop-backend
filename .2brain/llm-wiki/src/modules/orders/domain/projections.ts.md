---
source: src/modules/orders/domain/projections.ts
source_sha256: db184f53c5df3be63b5820d814e4347e2c08bf79d49a4fa8186a5697d2203f0b
context_sha256: 4ff7b84481b4e628b08ed1f0dd5a2d6f98a3519915376ae84c00f7f6a57a3124
generated_at: 2026-12-15T06:19:36.889157+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/projections.ts

## Purpose
Defines the order statuses that sit beside an order's own `status`: Shopify's `financial_status` (`OrderPaymentStatus`) and `returnStatus` (`OrderReturnStatus`). `orders` cannot import `payments` or `returns`, so it can't derive money or return state on read. Those two values are stored, and the owning module stamps them through the orders module's service door. The file holds the pure mappings between stored fields and the exposed statuses, with no I/O. `fulfillment_status` is not handled here. It lives in `./fulfillment`.

## Key elements
- `STAMPED_PAYMENT_STATUSES` / `StampedPaymentStatus`: the refund states `payments` stamps (`partially_refunded`, `refunded`). `unpaid` and `paid` are derived, never stored.
- `STAMPED_RETURN_STATUSES` / `StampedReturnStatus`: the return states `returns` stamps (`requested`, `in_progress`, `partially_returned`, `returned`). `none` is never stored.
- `paymentStatusOf(stamped, paidAt)`: returns the stamped refund state if there is one. Otherwise it returns `'paid'` if `paidAt` is set, else `'unpaid'`.
- `returnStatusOf(stamped)`: returns the stamped value, or `'none'`.
- `paymentStatusFilter(status)`: builds the Mongo filter that is the inverse of `paymentStatusOf`.
  - `paid` becomes `{ paymentStatus: null, paidAt: { $ne: null } }`.
  - `unpaid` becomes `{ paymentStatus: null, paidAt: null }`.
  - A refund state becomes `{ paymentStatus: status }`.
- `returnStatusFilter(status)`: the inverse of `returnStatusOf`. `none` becomes `{ returnStatus: null }`. Any other value becomes `{ returnStatus: status }`.

## Relationships
- Imports `OrderPaymentStatus` and `OrderReturnStatus` from `@types` (`src/types/index.ts`).
- Covered by `src/modules/orders/tests/unit/projections.test.ts`.
- The stored fields these functions read and query (`paymentStatus`, `paidAt`, `returnStatus`) are named in the filters and mappings. The Mongo schema in `src/modules/orders/model.ts` is a neighbor, but this file doesn't import it.
- `src/modules/orders/domain/index.ts` is a graph neighbor. This file shows no direct interaction with it.

## Notes
- Because `paymentStatusOf` and `paymentStatusFilter` must stay in sync, change them together. The same goes for `returnStatusOf` and `returnStatusFilter`.
- The filters rely on unstamped fields being `null` or absent. A Mongo `null` match covers both.
- Both stamped-status arrays use `satisfies`, so the compiler checks that their members are valid enum values.
