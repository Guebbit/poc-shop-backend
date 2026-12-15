---
source: src/modules/invoicing/tests/integration/download.test.ts
source_sha256: 7ba5b73e2ae05a4cc063d196d5f8ff1ffd9781fa263a54b3ecc8d2550287eec3
context_sha256: c2e3c65126acc129030aa64a806e9627f31b3aec5053df3e3fce6d77dc9d95a7
generated_at: 2026-12-15T06:16:59.873812+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/integration/download.test.ts

## Purpose
Integration test suite for the invoice download endpoint `GET /orders/{id}/invoice` (and, per the module doc, `/credit-notes`) over real HTTP. It covers the 404 for an order that has not been invoiced, the 200 once it has, ownership scoping consistent with other order reads, and the stored-PDF behaviour.

## Key elements
- **`authenticateAnotherUser()`**: creates a second verified customer (`stranger@example.com`) and logs in through `/account/login`. It returns `{ user, bearer }`. It exists because `authenticateAs('user')` always uses the same default address, which collides when a test needs two customers.
- **`jest.mock('@modules/browser')`**: stubs `renderHtmlToPdf` to resolve `Buffer.from('pdf')`, since the test environment has no real Chromium. Tests read the rendered HTML from `mock.calls`.
- **`setupTestDb()` and `afterEach(emptyFileSandbox)`**: set up the test DB and sweep the PDFs stored in the file sandbox by each case.
- **`waitUntilInvoiced(orderId, bearer)`**: uses `eventually` to poll the invoice endpoint until it returns 200. This waits out the fire-and-forget `ORDER_STATUS_CHANGED` listener that freezes the invoice.
- **`describe('GET /orders/{id}/invoice')`** cases:
  - A never-paid order returns 404 `ORDER_INVOICE_NOT_ISSUED`.
  - A paid order returns 200 with `application/pdf` and `cache-control: private, no-store`.
  - The buyer address is rendered in plaintext, while the invoice row stores it encrypted.
  - The invoice renders the seller as it was at issue time (`Guebbit Demo Shop Srl`), even after `NODE_LEGAL_NAME` is changed.
  - The HTML contains the order number and an inline base64 SVG logo. It has no external `http(s)` src/href and no credit-note `notice` banner.
  - A non-owner gets 404, so the endpoint answers with absence rather than refusal.
  - An admin can download another customer's invoice.
  - An admin download logs `admin.invoice.viewed` through a spy on `auditLogger.log`. The owner's own download does not.
- **`describe('… when the render queue is full')`**: with retention 0 (via `withEnvironmentOverrides`), a `ServiceBusyError` from the renderer produces 503 `SERVICE_UNAVAILABLE` with a `Retry-After` of at least 1.
- **`describe('… the stored copy')`**: after the first render, later downloads return the same body without calling `renderHtmlToPdf`.
- **`describe('GET /orders/{id} — the actions.invoice flag')`**: starts with a test that the flag is false before payment and true once the order is paid. The visible content ends partway through this block.

## Relationships
- **`@tests/*` support** (`tests/support/api.ts`, `environment.ts`, `eventually.ts`, `file-sandbox.ts`): provide the HTTP client and auth helpers (`api`, `authenticateAs`, `authenticateAsRole`), env overrides (`setEnvironment`, `withEnvironmentOverrides`), polling, and sandbox cleanup.
- **Factories** (`src/modules/orders/tests/factories.ts`, `src/modules/products/tests/factories.ts`, `src/modules/users/tests/factories.ts`): build the products, orders and users used as fixtures. `PLAIN_PASSWORD` is used for login.
- **`src/modules/orders/friends/payments.ts` (`markPaid`)**: marks the order paid, which triggers invoice creation through the status-change event. `src/modules/orders/services/status.ts` is a graph neighbor but is not referenced in the visible content.
- **`src/modules/invoicing/repository.ts`**: imported as `invoicingRepository` and used to read the stored invoice row for the order, to check that the billing address is not stored in plaintext.
- **`src/modules/invoicing/services/issue-credit-note.ts`**: imported (`issueCreditNote`), but the visible content does not use it. It is presumably for the credit-note tests further down.
- **`src/modules/browser/index.ts`**: `renderHtmlToPdf` is mocked here. `src/modules/browser/services/pdf.ts` is a graph neighbor but is not referenced directly in the visible content.
- **`src/infrastructure/runtime/busy.ts`**: supplies `ServiceBusyError` to simulate a full queue.
- **`src/infrastructure/adapters/logger.ts`**: supplies `auditLogger`, which is spied on to assert audit entries.

## Notes
- Invoices are generated asynchronously after payment, so tests must call `waitUntilInvoiced` before asserting on a download.
- Polling downloads the invoice, which renders and stores it. Tests that need a fresh render set `NODE_INVOICE_PDF_RETENTION_DAYS: '0'` so no stored copy hides the behaviour. The stored-copy test uses the default retention instead.
- Tests that assert on rendered HTML call `jest.mocked(renderHtmlToPdf).mockClear()` first, to discard calls made by polling.
- `authenticateAsRole` is imported, but it does not appear in the visible content.
