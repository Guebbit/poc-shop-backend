---
source: src/modules/invoicing/audit.ts
source_sha256: ef5f092e40e116c3eb5521605e7398d8a08631c00dae4c7307e23f17f0f12d57
context_sha256: 2e12ce89ed03566f1a5456d972d26a8d032effd22a2d432e8e45b6356b1f955e
generated_at: 2026-12-14T12:45:14.469911+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/audit.ts

## Purpose
Declares the audit action strings the invoicing module emits. It registers them with the infrastructure audit system by TypeScript module augmentation, not a shared enum. The file's header points to `src/modules/account/audit.ts` for the reasoning. The `admin.` prefix marks actions that only staff produce.

## Key elements
- **`invoicingAuditActions`**: a `const` object of action strings, keyed by event.
  - `ADMIN_INVOICE_VIEWED` = `'admin.invoice.viewed'`. Staff downloaded someone else's invoice PDF.
  - `ADMIN_CREDIT_NOTE_VIEWED` = `'admin.credit_note.viewed'`. Staff downloaded someone else's credit-note PDF, which carries the same buyer address.
- **`declare module '@infrastructure/observability/audit'`**: adds an `invoicing` entry to `AuditActionMap`. Its type is the union of the values of `invoicingAuditActions`.

## Relationships
The file has no imports. The graph lists `src/modules/invoicing/controllers/get-order-invoice.ts`, `src/modules/invoicing/controllers/get-order-credit-note.ts` and `src/modules/invoicing/module.ts` as neighbors. Their exact use of this file isn't visible here. The action descriptions fit the two controllers: invoice PDF downloads and credit-note PDF downloads. `module.ts` is the invoicing module's own file.

## Notes
- The `as const` assertion makes the values literal types. The augmented `AuditActionMap` depends on this to get a precise union instead of `string`.
- The augmentation takes effect through the type system, so this file needs no runtime registration.
