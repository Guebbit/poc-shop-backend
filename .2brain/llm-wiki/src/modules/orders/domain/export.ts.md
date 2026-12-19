---
source: src/modules/orders/domain/export.ts
source_sha256: 2cbd0634c5bc6e3d6e05cc98b43c8d75e05e3baf74500d92c5d2c2ae948c74b4
context_sha256: 2604110f2b0d7210428fe6ead3850ef30395c109e0d758cf56e3eced3acf3e30
generated_at: 2026-12-19T11:40:38.060076+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/export.ts

## Purpose
Defines the shape of one line of the orders CSV export: which columns exist, their order, and how an order maps to a row. The columns mirror the orders list, plus `currency` so a total is meaningful. Addresses are deliberately left out because they are field-encrypted at rest and an export is not a reason to decrypt them.

## Key elements
- `ORDER_CSV_COLUMNS` – the columns in file order (`createdAt`, `orderNumber`, `status`, `paymentStatus`, `fulfillmentStatus`, `returnStatus`, `email`, `lines`, `units`, `total`, `currency`, `paymentMethod`, `paidAt`). Each key doubles as the header.
- `OrderCsvColumn` – union type of those column names.
- `OrderCsvSource` – the subset of `Order` a row needs (a list row as the repository normalizes it). `createdAt` and `paidAt` are optional and may be a `Date` (normalized row) or an ISO string (serialized row).
- `toOrderCsvRow(order)` – pure function that returns a `Record<OrderCsvColumn, string | number>`. `lines` comes from `totalItems`, `units` from `totalQuantity`, and `total` from `totalPrice`. A missing `paymentMethod` becomes `''`.
- `isoOf` (private) – formats a date or ISO string as UTC ISO 8601, or `''` if undefined.

## Relationships
- Imports the `Order` type from `@types` (`src/types/index.ts`).
- Consumed by the export service (`src/modules/orders/services/export.ts`) and covered by `src/modules/orders/tests/unit/export.test.ts`.
- Probably re-exported through the domain barrel `src/modules/orders/domain/index.ts`. The file content doesn't show this.

## Notes
- Formula injection is not handled here. The email is included in the file, and `zod.email()` accepts values like `+cmd@example.com`, so a cell can start a formula. Escaping is the CSV writer's job (`escape_formulas`).
- `isoOf` passes the value to `new Date(...)`. An unparseable string would make `toISOString()` throw.
- Missing `createdAt` or `paidAt` becomes an empty cell. Only `paymentMethod` is explicitly defaulted. The other fields are passed through as-is.
- Background on the export is referenced in the module doc's `@see` tag: `docs/modules/orders.md#the-csv-export`.
