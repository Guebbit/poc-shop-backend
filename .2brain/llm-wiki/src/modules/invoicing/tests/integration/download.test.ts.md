---
source: src/modules/invoicing/tests/integration/download.test.ts
generated_at: 2026-12-14T12:50:03.581909+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/integration/download.test.ts

## Purpose
Integration test suite for `GET /orders/{id}/invoice` (and, per the module doc, `/credit-notes`) exercised over real HTTP. It covers the 404 for an order that hasn't been invoiced, the 200 PDF once it has, ownership scoping consistent with other order reads, admin access and audit logging, render-queue overload, stored-PDF caching, and the `actions.invoice` flag on `GET /orders/{id}`.

## Key elements
- **`authenticateAnotherUser`**: creates a second customer (`stranger@example.com`) and logs in via `/account/login`. It exists because `authenticateAs('user')` always mints the same default address.
- **`jest.mock('@modules/browser')`**: stubs `renderHtmlToPdf` to resolve `Buffer.from('pdf')`, so no Chromium is needed. Tests inspect `mock.calls` to read the rendered HTML.
- **`setupTestDb()`** and **`afterEach(emptyFileSandbox)`**: set up the test DB and sweep the PDFs stored on first render.
- **`waitUntilInvoiced(orderId, bearer)`**: polls the invoice endpoint with `eventually` until it returns 200. This waits out the fire-and-forget `ORDER_STATUS_CHANGED` listener that freezes the invoice. Each poll also renders and stores the PDF.
- **`describe('GET /orders/{id}/invoice')`** cases:
  - An unpaid order returns 404 `ORDER_INVOICE_NOT_ISSUED`.
  - A paid order returns 200 with `content-type: application/pdf` and `cache-control: private, no-store`.
  - The buyer address is rendered in plaintext, while the stored invoice row's `billingAddress` is not.
  - The seller shown is the one the invoice was issued with, not a later `NODE_LEGAL_NAME` change.
  - The HTML contains the order number and an inline base64 SVG logo, has no external `src`/`href` URLs, and has no credit-note `notice` banner.
  - A non-owner gets 404 ("absence, not refusal"), and an admin gets 200.
  - An `admin.invoice.viewed` audit entry is logged for an admin's download but not for the owner's.
- **Render queue full**: with retention 0, a `ServiceBusyError` from the renderer yields 503 `SERVICE_UNAVAILABLE` with a `Retry-After` header of at least 1.
- **Stored copy**: after the first render, later downloads return an identical body without calling `renderHtmlToPdf`.
- **`GET /orders/{id}` `actions.invoice` flag**: expected false before payment and true once paid. The visible content ends partway through this block.

## Relationships
- **Test support (`tests/support/api.ts`, `environment.ts`, `eventually.ts`, `file-sandbox.ts`)**:
  - `api`, `authenticateAs`, and `authenticateAsRole` are imported from `@tests/http`, which likely maps to `api.ts` (only `authenticateAs` and `api` are used in the visible part).
  - `setEnvironment` and `withEnvironmentOverrides` change env vars such as `NODE_INVOICE_PDF_RETENTION_DAYS` and `NODE_LEGAL_NAME`.
  - `eventually` does the polling, and `emptyFileSandbox` does the cleanup.
- **Factories (`users`, `products`, `orders`)**: `createUser`, `createProduct`, `createOrder`, `toOrderItem`, and `PLAIN_PASSWORD` build the fixtures.
- **`orders/friends/payments`**: `markPaid` triggers the status change that leads to invoice creation.
- **`modules/browser` (`index.ts`, `services/pdf.ts`)**: `renderHtmlToPdf` is mocked at the module index (`src/modules/browser/index.ts`).
- **`infrastructure/runtime/busy`**: `ServiceBusyError` is used to simulate a full render queue.
- **`infrastructure/adapters/logger`**: `auditLogger` is imported from it, and its `log` method is spied on to check admin-view audit records.
- **`invoicing/repository`**: `invoicingRepository` is imported from it, and `findInvoiceByOrderId` is called to check the stored row.
- **`invoicing/services/issue-credit-note`** and **`orders/services/status`**: imported or related, but their use isn't visible in the shown portion of the file.

## Notes
- Retention is set to `'0'` (`NODE_INVOICE_PDF_RETENTION_DAYS`) when a test needs every download to render afresh. A stored PDF would otherwise hide live reads or stop the renderer being reached.
- `waitUntilInvoiced` itself renders and stores PDFs, so tests call `mockClear()` on `renderHtmlToPdf` before asserting on render calls.
- `auditSpy` is created after invoicing finishes, so only the later downloads are counted.
