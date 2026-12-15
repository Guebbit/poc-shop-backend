---
source: src/modules/orders/tests/contract/export-schema-drift.contract.test.ts
source_sha256: c3be38177a2ec9e44dd45a3041431a2a8306bb6a9d6b624240204eb00de54a58
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T13:27:56.700915+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/contract/export-schema-drift.contract.test.ts

## Purpose
A contract test that keeps two hand-maintained pairs of OpenAPI schemas in step: `Order` / `ExportOrder` and `OrderTimelineEntryBase` / `OrderTimelineExportEntryBase`. The export schemas restate their sources flat instead of composing them with `allOf`. Two closed siblings can never validate together, and the Zod generator cannot compose them. The property lists therefore exist twice, and this test catches drift between them. It reads the module's own `openapi.yaml`, not the bundle.

## Key elements
- `ObjectSchema` (interface): the minimal schema shape the checks use: `properties`, optional `required`, optional `additionalProperties`.
- `spec`: the module's own `openapi.yaml`, located by a path relative to this test file and parsed with `yaml`.
- `order`, `exportOrder`, `timelineEntry`, `timelineExportEntry`: the four schemas destructured from `components.schemas`.
- `expectMirror(source, exported, field, inSource)`: asserts that the two schemas are identical apart from one `field`.
  - `inSource` says which side holds the extra field. The larger schema must list it in `properties`.
  - Property names must match once that field is removed.
  - `required` lists must match once that field is removed.
  - Every property the smaller schema shares must have a deep-equal definition in both schemas.
- Test `ExportOrder mirrors Order`:
  - `ExportOrder` differs only by `actions`, and `ExportOrder.additionalProperties` must be `false`.
  - `Order.required` contains `actions`, and `ExportOrder.required` does not.
- Test `OrderTimelineExportEntryBase mirrors OrderTimelineEntryBase`:
  - The export base differs only by `orderId` (the extra field is on the export side).
  - `orderId` must be required on the export base.

## Relationships
No graph neighbors. It depends only on the module's own OpenAPI contract file, plus `node:fs`, `node:path` and `yaml`.

## Notes
- The timeline bases are intentionally open (no `additionalProperties: false` check). The variants close the whole entry, and the header gives this as the reason.
- The `ExportOrder` closed-ness (`additionalProperties: false`) is asserted, but the timeline export base's is not.
- Required lists are compared as sorted copies, so order doesn't matter.
- The test uses `toSorted()` and the global `describe`/`it`/`expect` (a Jest/Vitest-style runner).
