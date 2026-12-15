---
source: src/modules/invoicing/config.ts
source_sha256: 0ea0797570c5ead3caf5cd5c31db792a639fd08a41c255b7c18f7c9d8190d629
context_sha256: 0fdbd5ab5066edcf1c1c91e76b8fa2bd38c4df61e64855ff09b922422bd2a406
generated_at: 2026-12-14T12:45:25.053398+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/config.ts

## Purpose
Declares the invoicing module's configuration. It defines how an invoice document is issued (provider, PDF and buyer-data retention) and where rendered PDFs are stored. The seller's own identity (legal name, VAT number, address) is not configured here. It lives in the `site` module, and this module requires it at boot.

## Key elements
- `invoicingConfig`: `defineConfig` block named `invoicing`. Its `check` is `requireOperator('the invoicing module')`. Its shape has these fields:
  - `NODE_EINVOICING_PROVIDER`: text, default `'pdf'`, lowercased. It names the e-invoicing provider the port resolves to.
  - `NODE_INVOICE_PDF_RETENTION_DAYS`: int, default `30`, min `0`. It sets how many days a stored PDF is kept before the reaper removes it. `0` keeps none.
  - `NODE_INVOICE_BUYER_RETENTION_YEARS`: int, default `10`, min `1`. It sets how many years after the end of the issue year the buyer block stays on a document.
- `documentStoreConfig`: `defineConfig` block named `documentStore`. It has one field, `NODE_DOCUMENT_STORE_PATH`, a text value defaulting to `tmp/storage/documents` (built with `path.join`). This is the private directory where rendered PDFs are kept until their retention window ends.

## Relationships
- `src/infrastructure/config/define.ts` supplies `defineConfig`.
- `src/infrastructure/config/fields.ts` supplies the `int` and `text` field builders.
- `src/modules/site/index.ts` exports `requireOperator`, which `invoicingConfig` uses as its boot-time check. The operator identity itself is in `src/modules/site/services/operator-identity.ts`.
- The other neighbors are `src/modules/invoicing/jobs.ts`, `src/modules/invoicing/module.ts`, `src/modules/invoicing/providers/document-store.ts`, `src/modules/invoicing/providers/index.ts`, `src/modules/invoicing/services/render.ts` and `src/modules/invoicing/services/retention.ts`. They are related through the dependency graph, and they are the natural consumers of these settings (provider choice, document storage, rendering, retention). The file itself does not show how they read them.

## Notes
- The module doc says the config is read per call, so a test can vary it per case.
- The two config blocks are separate. Only `invoicingConfig` has the operator-identity check. `documentStoreConfig` has none.
