---
source: src/modules/audit-logs/openapi.yaml
generated_at: 2026-12-19T11:21:25.361961+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the `audit-logs` module (version `0.1.0`). It declares the tenant-scoped, read-only action-history endpoint, the "who opened my data" endpoint, and the schemas they use. It also contributes this module's section to the account data export.

## Key elements
- **Tag `Audit`** (family `Core`): the tenant's action history, including platform-world rows. It is read-only and separate from Observability's operator-facing audit.
- **`x-personal-data`**: adds two sections to `AccountExportResponse` for `POST /account/export`.
  - `auditLog` is an array of `AuditEntryItem`.
  - `consultations` is an `AuditConsultations`.
  - Removing the module removes these sections.
- **`GET /audit`** (`listAuditEntries`):
  - Returns a filtered, paged list, newest first. `meta.totalItems` counts all entries matching the filters.
  - Auth is `bearerAuth` or `apiKeyAuth` with `read:AuditLog` (held by `admin` in the demo).
  - Query filters: `actor`, `action`, `outcome` (`success`/`failure`), `target`, `subject` (`subjectId`), `credential` (API key public name), `since` (exclusive), `until` (inclusive), and `flag`.
  - It also takes the shared `PageParam` and `PageSizeParam`.
  - Responses: 200 `AuditEntriesResponse`, 401, 403, 422.
- **`GET /account/consultations`** (`listAccountConsultations`, tag `Account`):
  - The caller's own list of when staff opened records about them. It shows the kind of record and the purpose, never the staff member.
  - It covers the last `windowDays` days.
  - Auth is `bearerAuth` only.
  - It is paged, newest first, and returns `AuditConsultationsPage` (or 401/422).
- **Schemas**:
  - `AuditFlag`: a string with `x-enum-from: AuditFlag`, the `metadata` keys that can be filtered on.
  - `AuditEntryItem`: the single audit row shape.
    - Required: `actorUserId`, `actorRole`, `actorScope`, `action`, `outcome`, `timestamp`, `level`.
    - Optional: `actorCredentialId`, `actorRoleName`, `ip`, `userAgent`, `requestId`, `traceId`, `targetType`, `targetId`, `subjectId` and `metadata`.
  - `AuditConsultations`: `windowDays` plus `entries`.
  - `AuditConsultation`: requires `timestamp`, `targetType`, `targetId` and `purpose`. The rest of its definition is not shown here.

## Relationships
- **`src/modules/audit-logs/authorization.yaml`**: the `read:AuditLog` permission used by `GET /audit` belongs to the module's authorization definition.
- **`src/modules/observability/module.ts`**: `GET /observability/audit` is served over the same trail. `AuditEntryItem` is shared by `GET /audit`, `GET /observability/audit` and the account export. The same `applyAuditLogTransform` serializer backs all three.
- **`src/modules/api-keys/openapi.yaml`**: the `apiKeyAuth` scheme, the `credential` filter and `actorCredentialId` all refer to API keys, for example `sk_a1b2c3d4`.

## Notes
- `metadata` is deliberately open (`additionalProperties: true`) because each action adds its own keys. Flags are booleans written `true` or absent. `changes` carries non-personal fields as `{from, to}`. `changedFields` carries personal or free-text field names only, since the trail is never scrubbed on erasure.
- The `flag` parameter and the `AuditFlag` schema exist only when some module adds flag values through `x-extends`. Otherwise the bundler drops both.
- `ip` is recorded as-is here. The platform trail answers a keyed digest instead (`hmac:` plus 12 hex characters).
- The `consultations` window is set by `NODE_AUDIT_RETENTION_DAYS`. Entries for records with no person to name are not included.
- `AuditEntryItem` has `additionalProperties: false`, and `action` must match dot notation such as `order.created`.
- Shared components (`PageParam`, `PageSizeParam`, `Unauthorized`, `Forbidden`, `ValidationError`) are referenced from `../../../shared/contracts/openapi.root.yaml`.
