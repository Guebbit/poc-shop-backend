---
source: src/modules/orders/services/export.ts
source_sha256: 6a2af089ead972d13eb69b0f3a98a49deadde163c7db91ef3e8f3227439a36de
context_sha256: d3755d1a609f0de13afafacf95c2a923e8e097186213ae16f3e6d86d808c2364
generated_at: 2026-12-19T11:45:26.653676+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/export.ts

## Purpose
Streams the orders list as a CSV without writing a file to disk or emailing a link, to avoid a forgotten file or a forwarded link (GDPR Art. 5(1)(e)). It reuses the list's filters and reads through a repository cursor. The caller pipes the result into the HTTP response. If the client hangs up, the pipeline destroys the stream and the cursor with it.

## Key elements
- `openOrderExport(search, authContext, context)` is the only export that does work. It does the following:
  - It applies the fulfillment filter and the caller's read scope.
  - It counts matching rows. If the count is over `orderExportMaxRows()`, it returns a 422 reject (`ERROR_CODES.ORDER_EXPORT_TOO_LARGE`, with a localized `orders.export.too-large` message) and reads no rows.
  - Otherwise it writes an audit row (`ADMIN_ORDERS_EXPORTED`, `outcome: 'success'`, `targetType: 'order'`) with the filter and `rowCount`. It then returns `{ source, csv }`.
- `OrderExport` is the interface for the result: `source` is an object-mode `Readable` of row objects, and `csv` is a `Transform` that turns them into CSV text.
- `csvRows` is an async generator over `orderRepository.streamMatching(filters, scope)`. It maps each order through `toOrderCsvRow`.
- `orderCsvWriter` builds a `csv-stringify` transform with these options:
  - `header: true`
  - `bom: true`, so Excel reads the file as UTF-8
  - `columns` taken from `ORDER_CSV_COLUMNS`
  - `escape_formulas: true`
- `auditedFilter` (internal) copies the filter for the audit row. It replaces any `email` value with `true`, so no personal data is stored.

## Relationships
- `./read` supplies `withFulfillmentFilter`, which is applied to the search before counting and streaming.
- `./scope` supplies `callerScope`, which derives the read scope from `AuthContext`.
- `../repository` supplies `orderRepository`, used to count matching rows and to stream them through a cursor.
- `../domain` supplies `ORDER_CSV_COLUMNS` and `toOrderCsvRow`.
- `../config` supplies `orderExportMaxRows`, the row cap.
- `../audit` supplies `ordersAuditActions`, and `@infrastructure/observability/audit` supplies `recordAudit`.
- `@infrastructure/http/response` supplies `generateReject`, used for the 422.
- `@infrastructure/i18n` supplies `t`, used for the error message.
- `@types` supplies `AuthContext`, `CallerContext` and `SearchOrdersRequest`.
- `@api/error-codes` supplies `ERROR_CODES`.

## Notes
- The count is the whole size guard. A refused export costs one count query and reads no rows.
- The audit row is written when the export is handed over, not when streaming finishes. It records the row count and the filter, never the rows.
- Paging fields in `search` are ignored. The file is the whole result.
- `escape_formulas` prefixes cells that start with `=`, `+`, `-`, `@`, tab or CR. It does not cover `\0` or the full-width `＝＋－＠`, and the source documents this as not handled.
- The return type is `Promise<OrderExport | ResponseReject>`, so callers must check which one they received.
