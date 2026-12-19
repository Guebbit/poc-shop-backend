---
source: src/modules/payments/controllers/get-payment-attention-counts.ts
source_sha256: 36111d2bc40db5b6bdbb4f5d57d6bb2fa857102e91c2cd6ad2565abb295324c3
context_sha256: 24e77855f1adad53ed5b4c751555563cb078560d40e7c706b38dc4245e9b91b7
generated_at: 2026-12-19T11:52:21.310086+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/controllers/get-payment-attention-counts.ts

## Purpose
Express controller for `GET /payments/attention/counts`. It returns how many rows each kind of `GET /payments/attention` lists, by delegating to the payment service and sending the result as a success response.

## Key elements
- `getPaymentAttentionCounts(_request, response)` is the only export. It calls `paymentService.attentionCounts()`. On success it passes the result to `successResponse(response, result)`. On failure it passes the error to `catchAs(response, 'getPaymentAttentionCounts')`. The request object is unused.

## Relationships
- `src/modules/payments/services/index.ts` provides `paymentService`. This controller calls its `attentionCounts()` method and does no counting itself.
- `src/infrastructure/http/response.ts` provides `successResponse`, which formats and sends the success payload.
- `src/infrastructure/http/controller.ts` provides `catchAs`, which handles errors. The string `'getPaymentAttentionCounts'` identifies this handler.
- `src/modules/payments/routes.ts` is the neighbor that wires this handler to the `/payments/attention/counts` route.

## Notes
- The handler uses a `.then().catch()` promise chain instead of `async/await`.
- The `.catch` also covers errors thrown inside the `.then` callback, such as from `successResponse`.
