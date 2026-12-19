---
source: src/modules/payments/controllers/get-payment-attention.ts
source_sha256: 474484ba6a7281d5687770f3658ce081bf1a15cca2e2319d82352bd8170af8ba
context_sha256: 37b707e9690922879ae5bf1a63a26c3b28ef954f7c9842798c337f479e6f5d8b
generated_at: 2026-12-19T11:52:30.113361+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/controllers/get-payment-attention.ts

## Purpose
Defines the controller for `GET /payments/attention`. The endpoint returns one page of payment items that still need a person's attention, one kind at a time. The kinds are stale, refused, reversed and over-refunded refunds, refunds owed by hand, and open disputes.

## Key elements
- `listAttentionQuerySchema` (module-private): the generated `ListPaymentAttentionQueryParams` schema, extended so `page` and `pageSize` use `pageSchema` and `pageSizeSchema`. These read the values as query-string text.
- `getPaymentAttention` (exported): a controller built with `createSearchController`. It uses the entity name `'paymentAttention'` and the schema above. Its `runSearch` callback calls `paymentService.listAttention(kind, { page, pageSize })`. `page` and `pageSize` are only included in the options object when they are truthy.

## Relationships
- `src/infrastructure/http/schemas.ts`: supplies `pageSchema` and `pageSizeSchema`, which replace the pagination fields in the generated query schema.
- `src/infrastructure/surfaces/create-search-controller.ts`: supplies the `createSearchController` factory, which this file uses to build the handler.
- `src/modules/payments/services/index.ts`: supplies `paymentService`, whose `listAttention` method does the actual lookup.
- `src/modules/payments/routes.ts`: the neighbor that wires this controller to the route. This file doesn't reference the router itself.

## Notes
- Omitted `page` or `pageSize` values are not passed to the service, so any defaults are left to the service.
- `kind` is passed straight through from the validated query. Its allowed values come from the generated `ListPaymentAttentionQueryParams` schema (imported from `@api/schemas.zod`), not from this file.
