---
source: src/modules/invoicing/jobs.ts
source_sha256: c000e1a85239fd5ff99d6bd8a158ea4fcc0f17694aff96a1ffc198590c5480c0
context_sha256: 368e6497b1c5c655897ef85665682e7cfea36b9be64259e6407ec271494a8b0e
generated_at: 2026-12-14T12:46:21.054025+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/jobs.ts

## Purpose
Declares the scheduled jobs owned by the `invoicing` module: one that reaps stored invoice PDFs past their retention window, and one that erases invoice buyer blocks that are due for erasure. The kernel's job registry picks up the exported list.

## Key elements
- `invoicingJobs`: a `readonly JobDeclaration[]` with two entries. Each entry spreads static metadata from `invoicingJobData` (imported from `./jobs.generated`) and adds a `run` function.
  - `reapInvoicePdfs`: calls `reapDocuments(NODE_INVOICE_PDF_RETENTION_DAYS * DAY_MS)`, then logs the `checked` and `reaped` counts at info level. It sets `connectFirst: false`.
  - `reapInvoices`: calls `eraseDueBuyers()`, then logs the returned result fields, spread into the log entry, at info level.

## Relationships
- `src/kernel/registry.ts`: supplies the `JobDeclaration` type that the exported array conforms to.
- `src/modules/invoicing/providers/document-store.ts`: supplies `reapDocuments`, which the PDF job runs.
- `src/modules/invoicing/services/retention.ts`: supplies `eraseDueBuyers`, which the buyer-block job runs.
- `src/modules/invoicing/config.ts`: `invoicingConfig()` provides `NODE_INVOICE_PDF_RETENTION_DAYS`.
- `src/domain-primitives/time.ts`: provides `DAY_MS`, used to convert retention days to milliseconds.
- `src/infrastructure/adapters/logger.ts`: its `logger` records each job's outcome at info level.
- `src/modules/invoicing/module.ts` is listed as a graph neighbor, but this file does not import it.

## Notes
- A retention of zero days means a window of nothing, so everything stored is reaped.
- `connectFirst: false` on the PDF job is explained in the file: the sweep never touches Mongo, and only the outcome record does. The buyer-block job does not set it.
- The retention config is read inside `run`, when the job fires, not at import time.
- The per-job metadata comes from a generated file, `./jobs.generated`, which is not described here.
