---
source: src/modules/invoicing/tests/factories.ts
source_sha256: cbf1d8a22243548070ecc2ae2654dcca4a9ed5778f3e97baa4f062a6d813b2a7
context_sha256: 41742c4e1b0743e3efd96523becef794a4a2a951b3e1300c2967130ef2a8309b
generated_at: 2026-12-14T12:49:31.393026+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/factories.ts

## Purpose
Test helpers for the invoicing module. Invoices are frozen by a fire-and-forget `ORDER_STATUS_CHANGED` listener, so tests can't read them synchronously. This file gives tests a way to wait for the invoice and re-exports the credit-note issuer so sibling modules can freeze credit notes directly.

## Key elements
- `waitForInvoice(orderId)` polls `invoicingRepository.findInvoiceByOrderId` through `eventually`. Once an invoice exists, it fetches and returns it. It throws `Error('the invoice was never frozen')` if the invoice is still missing after the polling window.
- `issueCreditNote` is re-exported from `../services/issue-credit-note`. It freezes a credit note from the amounts given. A comment says it is deliberately not on `invoicingService`, because only the module's own `payment.refunded` listener runs it in production.

## Relationships
- `../repository` (`invoicingRepository`): `waitForInvoice` calls `findInvoiceByOrderId` on it.
- `../services/issue-credit-note`: the source of the re-exported `issueCreditNote`.
- `tests/support/eventually.ts`: provides the `eventually` polling helper, imported as `@tests/eventually`.
- The invoicing integration tests (correct-invoice, credit-note-catch-up, issue-credit-note, issue-invoice, reencrypt, retention), `src/modules/stats/tests/integration/stats.test.ts` and `tests/contract/ownership-shop.contract.test.ts` are graph neighbors. They are the consumers of these helpers. The file itself doesn't show which helper each one uses.

## Notes
- `waitForInvoice` queries the repository twice: once inside the `eventually` predicate, then again to get the actual invoice. The predicate only checks that the result is truthy.
- The `issueCreditNote` re-export sits between import statements. It is still a plain re-export.
