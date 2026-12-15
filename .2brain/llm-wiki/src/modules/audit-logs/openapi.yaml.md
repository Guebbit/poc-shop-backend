---
source: src/modules/audit-logs/openapi.yaml
source_sha256: 3acffd1553a9d8d953e71eba539a8d59b20b88e9c4e44bb59977d109a1dc16fa
context_sha256: 24f8c7bee9b9d86485d26e09efe6347586324d332c2cc859b075ae869ceebf7a
generated_at: 2026-12-14T12:13:49.179942+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/openapi.yaml

## Purpose
The OpenAPI 3.1 contract for the `audit-logs` module (version `0.1.0`). It defines the tenant-facing, read-only action history (`GET /audit`), a "who opened my data" endpoint for the caller (`GET /account/consultations`), and the schemas those endpoints share. It also registers this module's section of the account data export.

## Key elements
- **Tag `Audit`** (`x-family: Core`): the tenant's action history. It is read-only and separate from Observability's operational audit, which is the platform operator's view.
- **`x-personal-data`**: adds two sections to `AccountExportResponse` for `POST /account/export`.
  - `auditLog`: an array of `AuditEntryItem`.
  - `consultations`: an `AuditConsultations` object.
  - Removing the module removes these sections.
- **`GET /audit`** (`listAuditEntries`):
  - Returns a filtered, paged trail, newest first, with no `sort` parameter.
  - Requires `read:AuditLog` through `bearerAuth` or `apiKeyAuth`. The description says `admin` holds it in the demo.
  - Query filters: `actor`, `action`, `outcome` (`success`/`failure`), `target`, `subject`, `credential`, `since` (exclusive), `until` (inclusive) and `flag`.
  - Paging uses the shared `PageParam` and `PageSizeParam`.
  - `meta.totalItems` counts all entries matching the filters, not just the page.
  - Error responses: 401, 403 and 422.
- **`GET /account/consultations`** (`listAccountConsultations`):
  - Filed under the `Account` tag.
  - Uses `bearerAuth` with no scopes.
  - Returns a paged `AuditConsultationsPage` listing when staff opened the caller's records, with the record kind and the purpose. It never names the staff member.
  - It covers only the last `windowDays` days, matching audit retention.
  - Error responses: 401 and 422.
- **Schemas**:
  - `AuditFlag`: a string type whose values come from `x-enum-from: AuditFlag`.
  - `AuditEntryItem`: the single row shape used for every audit read. Required fields are `actorUserId`, `actorRole`, `actorScope`, `action`, `outcome`, `timestamp` and `level`.
    - `actorRole` is one of `admin`, `user`, `anonymous` or `system`.
    - `actorScope` is `tenant` or `platform`.
    - `action` is a dot-notation name.
    - `level` is `info` or `warn`.
    - It has optional fields such as `actorCredentialId`, `subjectId`, `ip`, `requestId` and `traceId`.
    - `metadata` is an open object.
  - `AuditConsultations`: has `windowDays` and an `entries` array of `AuditConsultation`.
  - `AuditConsultation`: has required fields `timestamp`, `targetType`, `targetId` and `purpose`. The file is cut off partway through this schema.

## Relationships
- **`shared/contracts/openapi.root.yaml`**: supplies the shared `PageParam` and `PageSizeParam` parameters. It also supplies the `Unauthorized`, `Forbidden` and `ValidationError` responses, all referenced by relative `$ref`. The `Account` tag and the `AccountExportResponse` schema are not defined here, so they presumably live there.
- **`src/modules/audit-logs/authorization.yaml`**: likely defines the `read:AuditLog` permission used in this file's `security` requirements. That file's content was not provided.
- **`src/modules/audit-logs/module.yaml`**: the module's manifest. This file only declares the module's contract and its export hook.

## Notes
- **Flag parameter**: the `AuditFlag` schema has no values of its own. Other modules add flags through `x-extends` (an `openapi.audit-logs.yaml` in that module). If no module adds a flag, the bundler drops both the schema and the `flag` query parameter.
- **Shared serializer**: `GET /audit`, `GET /observability/audit` and the account export all return `AuditEntryItem`, serialized by `applyAuditLogTransform`.
- **IP field**: `ip` is the recorded address here. The platform trail instead returns a keyed digest of the form `hmac:` plus 12 hex characters.
- **Open `metadata`**: it is left open on purpose, because a closed schema would be generated from declared properties. Keys with a fixed meaning are boolean flags, `changes` (`{field: {from, to}}`) and `changedFields` (names only). Values of free-text and personal fields never enter the trail, because the trail is not scrubbed on erasure.
- **Time window**: `since` is exclusive and `until` is inclusive, so adjacent windows neither overlap nor miss events.
- **Retention**: `windowDays` follows `NODE_AUDIT_RETENTION_DAYS`.
