---
source: src/modules/audit-logs/service.ts
source_sha256: 7eb93b631c4ea7a1c17fcf3f9b0fe00a83c63553ed17a109998b2e70ddf70b02
context_sha256: 550b2524b82619b81f483dda14613ef3bb46712b54ca753f25bbf3c9ed5d14a6
generated_at: 2026-12-19T11:21:57.337548+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/service.ts

## Purpose
The audit-logs module's service layer. It persists audit entries emitted by `@infrastructure/observability/audit` (the sink) and serves the read paths. Those are the tenant staff view (`GET /audit`, gated on `read:AuditLog`), the platform operator's view (`GET /observability/audit`), and the account data-export and "who consulted my data" screens.

## Key elements
- **`record(entry)`**: the audit sink. It calls `auditLogRepository.create` fire-and-forget and returns `void`. Failures are swallowed: it increments `auditSinkFailuresTotal` and logs a warning. A Mongo failure therefore never fails the request that emitted the entry.
- **`search(filters)`**: a filtered page of entries, newest first. It applies `windowScope` (`since`/`until`) and `flagScope` (`flag`) plus `AUDIT_SORT`. `meta.totalItems` counts all matches, not just the page. Rejections propagate.
- **`searchIncidents(filters)`**: the operator's page. The query is restricted to `INCIDENT_SCOPE` plus the window scope, and every item goes through `presentIncidentEntry`.
- **`INCIDENT_SCOPE`**: an explicit allow-list of what the operator may see. It includes:
  - `security.*`, except `security.forbidden` rows marked `metadata.tenantRule: true`;
  - failed `auth.login`;
  - the actions in `INCIDENT_ACTIONS`: two-factor challenge failed, OAuth failed, refresh-token reuse detected, and webhook subscription auto-disabled.
- **`findOwnAuditEntries(userId)`**: every actor-only entry for an account, for the data export. It is unpaginated and reads by cursor via `ownEntriesPage` in pages of `OWN_ENTRIES_PAGE` (500, exported).
- **`findConsultationsOf(userId)`**: staff consultations of a person's data within the retention window, for the export. Returns `Consultations` (`windowDays`, `entries`).
- **`listConsultationsOf(userId, page)`**: a paginated version of the same data for `GET /account/consultations`. Returns `windowDays`, `items` and `meta`.
- **`setStaffReadPurposes(purposes)`**: installs the module-level map of action to human-readable purpose. It replaces any previous map. Tests also use it to install fixtures.
- **`Consultation` / `Consultations`**: exported types. A `Consultation` carries only `timestamp`, `targetType`, `targetId` and `purpose`, with no staff identity.
- **`auditLogService`**: the exported object bundling all of the above.

## Relationships
- **`repository.ts`**: all data access goes through `auditLogRepository` (`create`, `search`, `windowScope`, `flagScope`, `ownEntriesPage`, `consultationsOf`, `consultationsPage`). It also supplies `AUDIT_SORT` and the filter, row and cursor types.
- **`config.ts`**: `auditLogsConfig().NODE_AUDIT_RETENTION_DAYS` sets the consultation window.
- **`metrics.ts`**: `auditSinkFailuresTotal` counts sink write failures.
- **`presenter.ts`**: `presentIncidentEntry` pseudonymises incident rows.
- **`model.ts`**: `AuditLogDocument` is the type `record` casts entries to.
- **`src/infrastructure/observability/audit.ts`**: supplies the `AuditEntry` and `AuditAction` types. `record` is the sink it writes through.
- **`module.ts`**: registers `record` as the sink and calls `setStaffReadPurposes` from `onRegistered`.
- **`src/modules/audit-logs/controllers/get-audit.ts`, `src/modules/audit-logs/controllers/get-account-consultations.ts`**: callers of the read functions (their exact mapping to service methods isn't visible here).
- **`src/infrastructure/persistence/create-repository.ts`, `src/infrastructure/persistence/search.ts`**: supply the `PaginatedResult` and `PaginatedMeta` types.
- **`src/domain-primitives/time.ts`** (`DAY_MS`) and **`src/infrastructure/adapters/logger.ts`**: used for the window arithmetic and the failure log.
- **`src/modules/audit-logs/tests/integration/incidents.test.ts`**: a test neighbor.

## Notes
- `record` is deliberately fail-open. The audit *logger* holds the compliance record, and this copy is only the queryable one. The `void` plus `.catch()` prevents unhandled rejections.
- `staffReadPurposes` is empty until boot. Its keys double as the list of actions that count as a consultation.
- `findOwnAuditEntries` returns the actor's own rows only, by design, to avoid leaking other people's data (GDPR Art. 15).
- Consultation answers are limited to `NODE_AUDIT_RETENTION_DAYS`. Retention is not extended to answer them, and records with no `subjectId` can't appear.
- `security.unauthorized` is never stored, so 401s don't appear in the incident view.
- The `Stryker disable` comments exclude the failure log from mutation testing.
