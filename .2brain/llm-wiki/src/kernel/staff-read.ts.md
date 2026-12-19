---
source: src/kernel/staff-read.ts
generated_at: 2026-12-19T11:09:02.675798+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/staff-read.ts

## Purpose
Records the audit entry `admin.<resource>.viewed` when staff read someone else's record. A customer reading their own data is not an event, so only callers holding the resource's staff read rule (`display:<Subject>` or `read:<Subject>`) are recorded, and not when the record is their own. It covers detail reads only, because a list would write one entry per page.

## Key elements
- **`StaffReadTarget`** (interface): describes one staff read.
  - `key`: the wide-read permission rule (`PermissionRuleId`) whose holder counts as staff, e.g. `display:Note`.
  - `action`: the `AuditAction` to record.
  - `targetType`: the resource kind, e.g. `note`.
  - `targetId`: the record's id.
  - `subjectId` (optional): the person whose data the record holds. It is stored on the audit row so "who looked at my data" is a single query. It is absent for records that aren't a person's.
- **`recordStaffRead(request, target)`**: returns `void`. It does nothing unless `request.caller` exists and holds `target.key`, and it also does nothing for a session caller reading their own record. Otherwise it calls `recordAudit` with `outcome: 'success'` and the target fields.

## Relationships
- **`@kernel/ability`**: `heldRules(caller)` supplies the set of rules the caller holds, which is checked for the rule named by `target.key`.
- **`@kernel/permissions`**: supplies the `PermissionRuleId` type for `key`.
- **`@infrastructure/http/request`**: `callerContextOf(request)` builds the context passed to the audit call.
- **`@infrastructure/observability/audit`**: `recordAudit` writes the entry, and `AuditAction` types the `action` field.
- **Detail controllers** (`get-order`, `get-order-invoice`, `get-order-credit-note`, `get-return`, `get-task`, `get-user`): these are graph neighbors, so they are presumably where `recordStaffRead` is called. The file itself doesn't show the call sites.

## Notes
- "Own" applies to sessions only. An API key shares its minter's id but is not the minter. The self-read exemption is therefore skipped when `request.credentialId` is set, and a key reading its minter's record is recorded.
- The self-read check also requires `subjectId` to be defined. A target with no `subjectId` is always recorded for a staff caller.
- The request must already be past `getAuth`, because the function reads `request.caller`.
- The module header refers to `docs/understand/defences/authorization.md#a-rule-is-not-a-licence-over-everyone`.
