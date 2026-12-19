---
source: src/modules/invoicing/module.yaml
source_sha256: 0f297997e970634c17eaf49a4ad9ad52bc8c15146fa17b808bad89276cece39f
context_sha256: 76dcc906ab40bafc0728e78695e98e2eadd48dc9f73bbc7935561739535852b8
generated_at: 2026-12-19T11:33:16.565879+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/module.yaml

## Purpose
Declarative manifest for the `invoicing` module. It describes the module as holding frozen invoice and credit-note documents, issued from payment and refund events. It also declares the module's dependencies, rate limit and scheduled jobs.

## Key elements
- **`summary` / `subdomain` / `tags`**: Module description. The subdomain is `supporting` and the tag is `tier:shop`.
- **`dependsOn`**: Modules this one relies on:
  - `browser`: `renderHtmlToPdf`, the single Chromium that prints a document.
  - `orders`: the VAT breakdown, the seller's jurisdiction, and an auth-scoped order read.
  - `payments`: the `PAYMENT_REFUNDED` event, from which a credit note is issued.
  - `shop`: the seller block frozen on every document, and the zone its numbers are counted in.
  - `site`: `operatorIdentity`, which supplies the seller block frozen on every document.
  - `tax-rules`: the country's printing rules (exemption reasons, stamp), frozen on a document.
- **`rateLimits.invoicingRender`**: "Invoice / credit-note renders". It uses the namespace `invoicing-render`. The env var `NODE_INVOICING_RATE_LIMIT_MAX` sets the maximum, and the default is 20. `windowMs` is `shared`. It applies to `GET /orders/{id}/invoice` and `GET /orders/{id}/credit-notes/{creditNoteId}`, and it is keyed on the account, not the address. It is marked `audited: true`.
- **`jobs.reapInvoicePdfs`** (`reap:invoice-pdfs`, cron `8 2 * * *`): Deletes stored invoice and credit-note PDFs past their retention window. The next download renders again.
- **`jobs.reapInvoices`** (`reap:invoices`, cron `14 2 * * *`): Blanks the buyer block of an invoice or credit note once its tax retention has ended. The numbered document stays and its cached PDF is deleted.

## Relationships
- `module.ts`: Sits alongside this manifest in the module directory. The manifest declares the job names, the rate-limit entry and the dependencies. Any wiring of these in code is not visible in this file.
- `openapi.yaml`: The rate limit names the two endpoints it covers, `GET /orders/{id}/invoice` and `GET /orders/{id}/credit-notes/{creditNoteId}`. Those are the routes the module's API spec would be expected to describe.

## Notes
- The rate limit is keyed per account on purpose. Each hit launches a Chromium, and an address-keyed budget would let one signed-in account behind a shared address starve other callers on that address.
- The two reaper jobs do different things. `reap:invoice-pdfs` removes only cached PDFs, which can be regenerated. `reap:invoices` blanks the buyer block after tax retention ends and also deletes the cached PDF. The numbered document itself stays.
- Both jobs run nightly, at 02:08 and 02:14. The file does not state a timezone.
