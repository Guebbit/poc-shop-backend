---
source: src/modules/audit-logs/authorization.yaml
source_sha256: da9bb97871bf508160ce8545153cbe5750687381c287f4ff45576711ca2606c9
context_sha256: 1a9d7c18835c4142d136026d9ef7483427d707f886293c3311e90401bdb67e59
generated_at: 2026-12-14T12:12:47.523140+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/authorization.yaml

## Purpose
Declares the authorization rules and permission sets for the `audit-logs` module. It defines a single read-only permission on the audit trail and bundles it into a named set. The module has no write permission, because nothing edits an audit row.

## Key elements
- **`rules`**: a list of permission rules. The file has one:
  - `read:AuditLog` has action `read`, subject `AuditLog`, module `audit-logs` and scope `tenant`. It lets the holder read the audit trail.
- **`sets`**: a list of named permission bundles. The file has one:
  - `AuditDisplay` (module `audit-logs`) is described as "Read the audit trail". It contains the rule `read:AuditLog`.

## Relationships
- The neighbors are `authorization-roles.yaml` and `openapi.yaml`, but this file doesn't reference either. Only the file's own content is described here.
- Rules are referenced in the form `action:Subject`, as in `read:AuditLog` inside the `AuditDisplay` set. A role or API definition would refer to these names.

## Notes
- The scope is `tenant`, so the read permission is tenant-scoped.
- The file defines no create, update or delete rules. A new write permission would be a deliberate change to the module's design.
