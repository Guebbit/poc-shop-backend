---
source: src/modules/orders/services/export.ts
source_sha256: 6a2af089ead972d13eb69b0f3a98a49deadde163c7db91ef3e8f3227439a36de
context_sha256: cb6cd03f7065b89c66cde6d3221e5bbedc27b6ac4e82c98515f57e19a1c6ccc3
generated_at: 2026-12-15T06:21:59.849174+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/export.ts

## Purpose
Streams the orders list as a CSV without writing to disk or mailing a link. The file reuses the list's filters, reads matching orders through a repository cursor, and returns a stream pair for the caller to pipe into the HTTP response. Nothing is stored or sent, which the file's header comment ties to GDPR Art. 5(1)(e). If the client disconnects, the caller's `pipeline` destroys the stream and the cursor with it.

## Key elements
- **`openOrderExport(search, authContext, context)`**: the only export. It does the following:
  1. Applies `withFulfillmentFilter` and `callerScope` to the search.
  2. Counts matching rows. If the count exceeds `orderExportMaxRows()`, it returns a 422 `ResponseReject` with `ERROR_CODES.ORDER_EXPORT_TOO_LARGE` and a translated message (`orders.export.too-large`). No rows are read in that case.
  3. Otherwise writes an audit record with `recordAudit` and returns `{ source, csv }`.
- **`OrderExport`** (interface): `source` is an object-mode `Readable` of row objects. `csv` is a `Transform` that turns them into CSV text.
- **`csvRows`** (private async generator): iterates `orderRepository.streamMatching(filters, scope)` and yields `toOrderCsvRow(order)`. `Readable.from` wraps it.
- **`orderCsvWriter`** (private): a `csv-stringify` writer with `header`, `bom` (so Excel reads UTF-8), `columns` from `ORDER_CSV_COLUMNS`, and `escape_formulas`.
- **`auditedFilter`** (private): copies the filters for the audit row. An `email` filter is replaced with `email: true`, so the address is never recorded.

## Relationships
- **`src/modules/orders/repository.ts`**: imports `orderRepository` and uses its `countMatching` for the pre-flight cap check and its `streamMatching` for the cursor behind the stream.
- **`src/modules/orders/services/index.ts`**: a neighbor in the dependency graph. The file's content does not show how the two interact.
- Other imports:
  - `./read` (`withFulfillmentFilter`)
  - `./scope` (`callerScope`)
  - `../domain` (`ORDER_CSV_COLUMNS`, `toOrderCsvRow`)
  - `../config` (`orderExportMaxRows`)
  - `../audit` (`ordersAuditActions`)
  - shared infrastructure for i18n, HTTP rejects, and audit

## Notes
- The cap check is the only size guard. It costs one count query and happens before any stream is created.
- The audit row records the filter (without the email value) and `rowCount`, never row data. It is written when the export is handed over, not when streaming finishes. A client that disconnects mid-stream still leaves a `success` audit entry.
- Paging in `search` is ignored, and the file holds the whole result.
- `escape_formulas` prefixes cells that start with `=`, `+`, `-`, `@`, tab or CR. The code comment says `\0` and the full-width `＝＋－＠` are not handled.
- The audit and the stream use different filters. The audit records the original `search`, while the stream uses the filters after `withFulfillmentFilter`.
