---
source: src/modules/orders/domain/export.ts
source_sha256: 2cbd0634c5bc6e3d6e05cc98b43c8d75e05e3baf74500d92c5d2c2ae948c74b4
context_sha256: d45ff3ff210b8c07dd63dbc70cd29d06cde96eb3819b22dbae6cd51c07bec236
generated_at: 2026-12-15T06:19:13.112864+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/export.ts

## Purpose
Defines what one line of the orders CSV export contains and how an order becomes a row. The columns mirror the orders list, plus `currency`, since a total is meaningless without it. Addresses are deliberately left out because they are field-encrypted at rest, and an export is not a reason to decrypt them. See `docs/modules/orders.md#the-csv-export`.

## Key elements
- `ORDER_CSV_COLUMNS`: a readonly tuple of the 13 columns in file order. Each key is also the header: `createdAt`, `orderNumber`, `status`, `paymentStatus`, `fulfillmentStatus`, `returnStatus`, `email`, `lines`, `units`, `total`, `currency`, `paymentMethod`, `paidAt`.
- `OrderCsvColumn`: the union type of those column names.
- `OrderCsvSource`: the input shape. It is a `Pick` of `Order` (status fields, `email`, `totalItems`, `totalQuantity`, `totalPrice`, `currency`, `paymentMethod`) plus optional `createdAt` and `paidAt`, each a `string | Date`. A normalized repository row carries a `Date`, and a serialized one carries an ISO string.
- `toOrderCsvRow(order)`: a pure function that returns a `Record<OrderCsvColumn, string | number>`.
  - `lines` comes from `totalItems`, which counts order lines.
  - `units` comes from `totalQuantity`, which is the quantity across all lines.
  - `total` comes from `totalPrice`.
  - A missing `paymentMethod` becomes `''`.
- `isoOf` (private): formats a date as ISO 8601 in UTC, or `''` when the value is undefined.

## Relationships
- Imports the `Order` type from `@types` (`src/types/index.ts`) and uses it only as a type.
- `src/modules/orders/domain/index.ts` is the domain module's entry point and is a graph neighbor of this file. The file itself does not show how it is re-exported.
- `src/modules/orders/tests/unit/export.test.ts` is the unit test for this file.

## Notes
- This file does not escape formulas. The email is in the export, and `zod.email()` accepts values like `+cmd@example.com`, so a cell can start a formula. Escaping is the CSV writer's job (`escape_formulas`).
- Because row keys are typed against `ORDER_CSV_COLUMNS`, adding a column means changing the tuple and `toOrderCsvRow` together.
- `new Date(value).toISOString()` throws a `RangeError` on an unparseable date string. Only `undefined` is treated as empty.
