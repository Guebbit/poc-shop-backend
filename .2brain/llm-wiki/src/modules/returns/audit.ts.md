---
source: src/modules/returns/audit.ts
source_sha256: e296abccaafc03d9e943004548f5df33a61ac7ec4cd7689586b36a7a676bb875
context_sha256: e689282dcceaf574ee421b73b6df870f9801b478d7fa9148f1cfe8795af66383
generated_at: 2026-12-14T13:59:01.844083+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/audit.ts

## Purpose
Declares the audit action strings the returns module emits. It also registers them with the shared audit infrastructure through TypeScript module augmentation, not a shared enum. The header points to `src/modules/account/audit.ts` for the reasoning. The `admin.` prefix marks actions only staff can perform.

## Key elements
- `returnsAuditActions`: a `const` object mapping event keys to action strings:
  - `ADMIN_RETURN_VIEWED` → `admin.return.viewed` (staff opened a return's detail)
  - `RETURN_REQUESTED` → `return.requested` (the only non-`admin.` action)
  - `ADMIN_RETURN_APPROVED` → `admin.return.approved`
  - `ADMIN_RETURN_DECLINED` → `admin.return.declined`
  - `ADMIN_RETURN_RECEIVED` → `admin.return.received`
  - `ADMIN_RETURN_PROOF_RECORDED` → `admin.return.proof_recorded` (staff recorded the carrier's proof of sending for an approved return)
  - `ADMIN_RETURN_CLOSED` → `admin.return.closed` (staff closed a received return by hand, with an optional note)
  - `ADMIN_RETURN_CANCELED` → `admin.return.canceled` (staff canceled an approved return whose goods never came, with an optional note)
- `AuditActionMap` augmentation: adds a `returns` key to the `AuditActionMap` interface in `@infrastructure/observability/audit`. Its type is the union of all values in `returnsAuditActions`.

## Relationships
The neighbor files are the likely consumers of these constants. The file itself imports nothing.
- `src/modules/returns/controllers/get-return.ts` fits `ADMIN_RETURN_VIEWED`.
- `src/modules/returns/services/decide.ts` fits approved and declined.
- `src/modules/returns/services/receive.ts` fits received.
- `src/modules/returns/services/proof.ts` fits proof recorded.
- `src/modules/returns/services/close.ts` fits closed.
- `src/modules/returns/services/cancel.ts` fits canceled.
- `src/modules/returns/services/outcome.ts`, `src/modules/returns/module.ts` and `src/modules/returns/tests/integration/service.test.ts` are also neighbors in the graph.
- The augmentation ties this module's actions into `@infrastructure/observability/audit`.

## Notes
- Because `returnsAuditActions` is `as const`, the action types are string literals. Adding an entry updates the `AuditActionMap` type automatically.
- Action strings follow the pattern `[admin.]return.<event>`.
