---
source: src/modules/orders/tests/integration/export.test.ts
source_sha256: ee028be3068c55abbefa8bab2d8c05ed0ac3be109e23290df17e87366a268143
context_sha256: b1fad62b05df5546db06be64568c114570097e140d2e121acb9adc7f0558de76
generated_at: 2026-12-14T13:29:45.005995+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/export.test.ts

## Purpose
Integration tests (real Mongo) for the orders CSV export, exercised through the order service's public `openOrderExport` call. They cover the file's columns, filters and ordering, spreadsheet-formula escaping, the row cap, the audit event, and read-scope limits.

## Key elements
- **`jest.mock('@infrastructure/observability/audit', ...)`**: replaces the audit port with `auditPortMock()` from `@tests/ports`. It is replaced, not spied on, because `jest.spyOn` can't redefine the non-configurable CommonJS namespace getter (reasoning lives in `cancel.test.ts`).
- **`setupTestDb()`** and an `afterEach` that calls `jest.restoreAllMocks()`.
- **`staff`**: `callerContextAs('admin', 'admin-1')`, the acting staff member for every export.
- **`csvOf(opened)`**: throws if the result is a refusal (has `success`). Otherwise it pipes `opened.source` through `opened.csv` and returns the text.
- **`orderOf(email, status?, createdAt?)`**: creates a user, a product priced `10.00`, and an order with one item of quantity 2.
- **`describe('the file')`**:
  - The header matches the contract's 13 columns, written out literally.
  - Only orders matching the filter appear, in `createdAt` sort order.
  - Date, status, and the `20.00,EUR` total show up in the lines.
  - No address data is present.
  - A cell starting with `=` is prefixed with `'`.
  - A customer caller (`asCustomer`) only gets their own orders.
- **`describe('the cap')`**: with `NODE_ORDER_EXPORT_MAX_ROWS=1`:
  - Two orders are refused with `success: false`, status 422, and code `ORDER_EXPORT_TOO_LARGE`. The refusal mentions the cap, and no audit event is emitted.
  - One order, exactly at the cap, goes through.
- **`describe('the audit row')`**:
  - Exactly one `ordersAuditActions.ADMIN_ORDERS_EXPORTED` event is emitted, with metadata `{ filter: { status: 'paid', email: true }, rowCount: 1 }`. The email address never appears in the audit calls.
  - Under `sort: ['email']`, `rowCount` equals the number of lines in the file.

## Relationships
- Calls the order service's `openOrderExport` through `orderService` from `src/modules/orders/services/index.ts`.
- Uses `ordersAuditActions` from `src/modules/orders/audit.ts`.
- Intercepts `emitAuditEvent` in `src/infrastructure/observability/audit.ts`, observed through `observePort`.
- Builds fixtures with the user, product, and order factories, including `toOrderItem`.
- Uses `OrderStatus` from `src/types/index.ts`.
- Test support:
  - `tests/support/setup-test-db.ts` sets up the database.
  - `tests/support/environment.ts` provides `setEnvironment`.
  - `tests/support/callers.ts` provides `asAdmin`, `asCustomer`, and `callerContextAs`.
  - `tests/support/ports.ts` provides `observePort` and `auditPortMock`.

## Notes
- The header is hard-coded on purpose, so a change to the code's column constant can't silently change the file and the test together. It follows `src/modules/orders/openapi.yaml`.
- The cap refusal is asserted to happen before any row is read, and with no audit event.
