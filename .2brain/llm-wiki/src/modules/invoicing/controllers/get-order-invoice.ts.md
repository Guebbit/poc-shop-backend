---
source: src/modules/invoicing/controllers/get-order-invoice.ts
source_sha256: abc4abc6d5dc1a797061427f75083afade4b76ee436a14f18fbe1bbb5606ce34
context_sha256: 0814df050f4125651ebeb354f89c89ba7b7c7604006114b909a018c8b659c4b3
generated_at: 2026-12-14T12:45:37.840266+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/controllers/get-order-invoice.ts

## Purpose
Express controller for `GET /orders/:id/invoice`. It returns an order's invoice as a PDF. It renders the PDF on the request thread when none is stored, then streams the bytes back. Non-admin callers can only see their own order's invoice.

Responses:
- `200`: the order has been invoiced.
- `404`: the order has no invoice yet (never paid, or a failed freeze, which never rolls back the payment), or the order doesn't exist.
- `500`: the render failed, for example in a build without the `browser` module's Chromium.

## Key elements
- **`getOrderInvoice(request, response)`** is the only export. Its flow:
  1. Validates `:id` with `requireId`. An unusable id gets `orders.not-found` before any query runs.
  2. Calls `invoicingService.invoiceForCaller(id, request.authContext)`. If `refused(response, result)` is true, it stops there.
  3. Takes `document` (the invoice) and `order` from `result.data`.
  4. Records a staff read via `recordStaffRead`.
  5. Calls `invoicingService.renderInvoicePdf(invoice)` and sends the result with `sendPdf` as `invoice-<number>.pdf`.
  6. Any rejection is handled by `catchAs(response, 'Invoice generation failed')`.

## Relationships
- `src/infrastructure/http/ids.ts` supplies `requireId`.
- `src/infrastructure/http/controller.ts` supplies `refused`, which short-circuits on a service refusal, and `catchAs`, which turns errors into the failure response.
- `src/modules/invoicing/services/index.ts` supplies `invoicingService`, which does the access-scoped lookup (`invoiceForCaller`) and the PDF rendering (`renderInvoicePdf`).
- `src/modules/orders/index.ts` supplies `buyerIdOf(order)`, used as the audit `subjectId`.
- `src/kernel/staff-read.ts` supplies `recordStaffRead`.
- `src/modules/invoicing/audit.ts` supplies `invoicingAuditActions`, whose `ADMIN_INVOICE_VIEWED` action is used for the audit entry.
- `src/modules/invoicing/controllers/send-pdf.ts` supplies `sendPdf`, which writes the PDF bytes to the response.
- `src/modules/invoicing/routes.ts` is presumably where this handler is mounted. This file doesn't show that.

## Notes
- The audit entry uses `key: 'display:Order'`, `targetType: 'invoice'`, and the action `ADMIN_INVOICE_VIEWED`.
- The audit `targetId` is `String(invoice._id)`, the row id, not the invoice number. The invoice and credit-note series both restart at 1 each year, and `GET /audit?target=` filters on `targetId` alone, so a number would be ambiguous.
- Rendering happens on the request thread, so a missing stored PDF makes the request slower.
- The handler returns a promise chain rather than being `async`. Both the refusal and the success path resolve without a value.
