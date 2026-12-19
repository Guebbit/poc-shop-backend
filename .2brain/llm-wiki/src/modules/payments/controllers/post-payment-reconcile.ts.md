---
source: src/modules/payments/controllers/post-payment-reconcile.ts
source_sha256: b0e0bf5f16161710875cfb8204cd58a4bee1b8df67090d83d368870232c556e1
context_sha256: 621c71434651d143799d17df4eddd87ca3de06fb2f31442d13b61fd15cc246bd
generated_at: 2026-12-19T11:52:41.330176+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/controllers/post-payment-reconcile.ts

## Purpose
Express controller for `POST /payments/:id/reconcile`. It lets staff mark a payment that has been refunded beyond what was paid as understood (reconciled), and responds with the updated payment. The route carries the `update:Payment` permission. Refusal rules live in the service, which rejects a payment that isn't over-refunded or that is already reconciled at its current excess.

## Key elements
- `postPaymentReconcile(request, response)`: the exported handler. Its steps are:
  1. Resolve the payment id with `requireId`, using the `payments.not-found` message. It returns early if the id is missing.
  2. Validate `request.body` against `ReconcilePaymentBody` with `parseBody`. It returns early if validation fails.
  3. Take `request.authContext` and call `markReconciled(paymentId, body.reason, authContext, callerContextOf(request))`.
  4. If `refused(response, result)` is true, stop. Otherwise call `presentWithActions(result.data, authContext)` and send the result with `successResponse(response, payment, 200)`.
  5. Route any rejection through `catchAs(response, 'postPaymentReconcile')`.

## Relationships
- `src/infrastructure/http/controller.ts`: provides `parseBody` (body validation), `refused` (writes the response when the service result is a refusal) and `catchAs` (error handler).
- `src/infrastructure/http/ids.ts`: `requireId` extracts and validates the `:id` param.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context passed to the service.
- `src/infrastructure/http/response.ts`: `successResponse` sends the 200 reply.
- `src/modules/payments/services/reconcile.ts`: `markReconciled` performs the reconciliation and returns a result that is either a refusal or data.
- `src/modules/payments/services/view.ts`: `presentWithActions` turns the reconciled payment into the response payload, taking the auth context.
- `src/modules/payments/routes.ts`: wires this handler to the route and attaches the `update:Payment` permission. This is stated in the file's header comment and isn't visible in the code.

## Notes
- The handler uses the non-null assertion `request.authContext!`. This is safe only because `getAuth, isAuth` run on the whole router, so the route must stay behind them.
- The handler returns early without a value when `requireId` or `parseBody` fails. Those helpers are expected to have already written the error response.
- Status and permission checks are not done here. The permission is enforced on the route and the refusal rules in the service.
