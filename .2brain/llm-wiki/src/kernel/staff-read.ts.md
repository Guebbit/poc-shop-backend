---
source: src/kernel/staff-read.ts
source_sha256: 4ea076a146331cb9ccc3d63683527bc1ff80337ae380b33f6a74d1cb07e32220
context_sha256: 6185eb865674695ecb69f6d17a990facc2012975183861cd856f82f178eecde9
generated_at: 2026-12-14T11:21:43.131873+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/staff-read.ts

## Purpose
Records the audit entry `admin.<resource>.viewed` when staff read someone else's record. A caller is treated as staff only if they hold the resource's wide-read rule (`display:<Subject>` or `read:<Subject>`). Customers reading their own data produce no event. It covers detail reads only, because a list read would write one entry per page.

## Key elements
- **`StaffReadTarget`** is the interface describing one staff read:
  - `key`: the `PermissionRuleId` that marks the holder as staff, e.g. `display:Note`.
  - `action`: the `AuditAction` to record.
  - `targetType`: the resource kind, e.g. `note`.
  - `targetId`: the record's id.
  - `subjectId?`: the person whose data the record holds. It is stored on the audit row so "who looked at my data" is a single query. Leave it unset for records that aren't a person's.
- **`recordStaffRead(request, target)`** returns `void`. It does nothing when:
  - there is no `request.caller`, or the caller doesn't hold `target.key` (checked via `heldRules(caller)`);
  - the request is a session (`request.credentialId === undefined`) and `target.subjectId` equals `caller.id`, meaning the caller is reading their own record.

  Otherwise it calls `recordAudit` with `outcome: 'success'` and the target fields.

## Relationships
- **`@kernel/ability`**: `heldRules` supplies the caller's rule set that the `key` is checked against.
- **`@kernel/permissions`**: provides the `PermissionRuleId` type used for `key`.
- **`@infrastructure/http/request`**: `callerContextOf(request)` builds the context passed to the audit call.
- **`@infrastructure/observability/audit`**: provides `recordAudit` and the `AuditAction` type.
- **Detail controllers** (`get-order`, `get-order-invoice`, `get-order-credit-note`, `get-return`, `get-task`, `get-user`) are the neighbors that sit on the detail-read side. They are the intended callers, after `getAuth`.

## Notes
- The self-read exemption applies only to sessions. An API key shares its minter's id but is not the minter, so a key reading its minter's record is still recorded.
- The function must be called after `getAuth`, because it relies on `request.caller` already being set.
- The module doc links to `docs/understand/defences/authorization.md#a-rule-is-not-a-licence-over-everyone`.
