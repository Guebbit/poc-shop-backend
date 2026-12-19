---
source: src/modules/audit-logs/service.ts
<<<<<<< HEAD
source_sha256: 7d9f99fc3b6265ce8883fdc92c1ad5e4d63afffd3e3249e038d1c7794ccdcfb8
context_sha256: 721087c89503cf81d59b1c16d98e61d450905f9ebd380a72f26a6f57bf9dd46c
generated_at: 2026-12-14T12:14:36.769365+00:00
=======
source_sha256: 7eb93b631c4ea7a1c17fcf3f9b0fe00a83c63553ed17a109998b2e70ddf70b02
context_sha256: 550b2524b82619b81f483dda14613ef3bb46712b54ca753f25bbf3c9ed5d14a6
generated_at: 2026-12-19T06:21:25.498971+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/service.ts

## Purpose
<<<<<<< HEAD
The audit-logs module's service layer. It persists emitted audit entries (the sink behind `@infrastructure/observability/audit`) and provides the read paths: the platform operator's incident view (`GET /observability/audit`), a tenant staff member's view (`GET /audit`, gated on `read:AuditLog`), and the account-level reads used for a person's own data export and consultations screen (GDPR Art. 15).

## Key elements
- **`record(entry)`**: the audit sink. It is fire-and-forget (returns `void`) and fail-open. It calls `auditLogRepository.create(...)`. On failure it increments `auditSinkFailuresTotal` and logs a warning, and it never throws.
- **`search(filters)`**: a filtered page of entries, newest first. It applies `windowScope` (since/until) and `flagScope` and sorts with `AUDIT_SORT`. `meta.totalItems` counts all matches, not just the page. Rejections propagate.
- **`INCIDENT_ACTIONS` / `INCIDENT_SCOPE`**: an explicit allow-list for the operator.
  - All `security.*` actions, except `security.forbidden` rows whose `metadata.reason` is in `TENANT_REFUSAL_REASONS`.
  - Failed `auth.login`.
  - Failed two-factor challenge, failed OAuth, refresh-token reuse, and webhook subscription auto-disabled.
- **`searchIncidents(filters)`**: `search` restricted to `INCIDENT_SCOPE` plus the time window. Each item is passed through `presentIncidentEntry`, which pseudonymises addresses.
- **`OWN_ENTRIES_PAGE`** (exported, 500): the page size used when an export walks an account's trail.
- **`findOwnAuditEntries(userId)`**: all entries where the user is the actor. It reads by cursor (`ownEntriesPage`) until `next` is empty and is unpaginated by design.
- **`Consultation` / `Consultations`** (exported interfaces): the person-facing shape (timestamp, targetType, targetId, purpose; no staff identity) and the `{ windowDays, entries }` wrapper.
- **`setStaffReadPurposes(purposes)`** (exported): installs the module-level map of action to human-readable purpose. This map also defines which actions count as consultations.
- **`findConsultationsOf(userId)`**: consultations of the person's data within the retention window, for the export.
- **`listConsultationsOf(userId, page)`**: the same data paginated, for `GET /account/consultations`.
- **`auditLogService`** (exported): the object exposing `record`, `search`, `searchIncidents`, `findOwnAuditEntries`, `findConsultationsOf` and `listConsultationsOf`.

## Relationships
- **`./repository`** (imported, not in the neighbor list): supplies `auditLogRepository`, `AUDIT_SORT` and the filter, cursor and row types. All queries go through it.
- **`./model`**: `AuditLogDocument` is the cast target when creating entries.
- **`src/infrastructure/observability/audit.ts`**: defines `AuditEntry` and `AuditAction`. This service is the persistence sink for it.
- **`src/infrastructure/persistence/create-repository.ts`** and **`src/infrastructure/persistence/search.ts`**: supply the `PaginatedResult` and `PaginatedMeta` types.
- **`src/modules/access/index.ts`**: `TENANT_REFUSAL_REASONS` keeps tenant rank refusals out of the operator's incident view. `src/modules/access/services/protection.ts` is a listed neighbor, but this file does not visibly interact with it.
- **`./config`**: `auditLogsConfig().NODE_AUDIT_RETENTION_DAYS` sets the consultation window.
- **`./metrics`**: `auditSinkFailuresTotal`.
- **`./presenter`**: `presentIncidentEntry`.
- **`src/infrastructure/adapters/logger.ts`**: logs failed sink writes.
- **`src/domain-primitives/time.ts`**: `DAY_MS`, used to compute the window start.
- **`./module`**: registers `record` as the sink from `onRegistered` and calls `setStaffReadPurposes`.
- **`./controllers/get-audit`** and **`get-account-consultations`**: the read-path consumers. `./index` is the module barrel.

## Notes
- The sink is fail-open on purpose. The audit logger has already written the compliance record, so a failed DB write only degrades the dashboard and must not turn a rejected request into a 500. Reads do the opposite and propagate errors.
- `staffReadPurposes` is empty until boot installs it. Until then, consultation queries match no actions.
- Consultations show only when, what and why. They never show which staff member looked (CJEU C-579/21).
- The consultation window equals the audit retention period. Retention is not extended to answer the request.
- `findOwnAuditEntries` is deliberately restricted to the caller's own actor rows, so an export cannot read past the caller.
- `security.unauthorized` is not stored, so no 401 appears in the incident view.
=======
The audit-log module's service layer. It is the persistence sink for emitted audit entries (`@infrastructure/observability/audit`). It also holds the read paths for the operator's incident view (`GET /observability/audit`), a tenant staff member's audit view (`GET /audit`, gated on `read:AuditLog`), and the account's own data export and consultations screen.

## Key elements
- **`record(entry)`**: the audit sink. It writes through `auditLogRepository.create` and returns `void`. It is fail-open: a failed write increments `auditSinkFailuresTotal` and logs a warning, and nothing is rethrown. The audit *logger* is the compliance record, and this copy is only the queryable one.
- **`search(filters)`**: a paginated, newest-first page of entries. It applies `windowScope` (`since`/`until`) and `flagScope` (`flag`) and sorts with `AUDIT_SORT`. `meta.totalItems` counts all matches, not just the page. Rejections propagate.
- **`searchIncidents(filters)`**: the platform operator's page. It ANDs the filters with `INCIDENT_SCOPE` and the time window, then maps each item through `presentIncidentEntry`.
- **`INCIDENT_SCOPE`** (not exported): an explicit allow-list of incident rows.
  - Included: `security.*`, failed `auth.login`, and the actions in `INCIDENT_ACTIONS` (failed 2FA challenge, failed OAuth, refresh-token reuse, webhook subscription auto-disabled).
  - Excluded: `security.forbidden` rows marked `metadata.tenantRule: true`.
- **`findOwnAuditEntries(userId)`**: every entry where the user is the actor, for the account export. It reads by cursor via `ownEntriesPage` in pages of `OWN_ENTRIES_PAGE` (500, exported) and is deliberately unpaginated.
- **`setStaffReadPurposes(purposes)`** (exported): installs the merged action-to-purpose map. The map is empty until boot, and tests use this to install fixtures.
- **`findConsultationsOf(userId)`**: for the export. It returns `{ windowDays, entries }` for staff consultations of the person's data within the retention window.
- **`listConsultationsOf(userId, page)`**: a paginated version of the same data for the person's own screen (`GET /account/consultations`).
- **`Consultation`, `Consultations`** (exported interfaces): the shapes returned to the data subject (timestamp, targetType, targetId, purpose).
- **`auditLogService`** (exported): the object exposing all of the above except the constants and `setStaffReadPurposes`.

## Relationships
- **`src/modules/audit-logs/repository.ts`**: all persistence goes through `auditLogRepository` (`create`, `search`, `windowScope`, `flagScope`, `ownEntriesPage`, `consultationsOf`, `consultationsPage`). It also supplies `AUDIT_SORT` and the `AuditLogSearchFilters`, `ConsultationRow` and `OwnEntriesCursor` types.
- **`src/modules/audit-logs/model.ts`**: `AuditLogDocument` is the cast target when creating entries.
- **`src/modules/audit-logs/metrics.ts`**: `auditSinkFailuresTotal` is incremented when `record` fails.
- **`src/modules/audit-logs/presenter.ts`**: `presentIncidentEntry` pseudonymises incident rows.
- **`src/modules/audit-logs/config.ts`**: `auditLogsConfig().NODE_AUDIT_RETENTION_DAYS` sets the consultation window.
- **`src/infrastructure/observability/audit.ts`**: provides the `AuditEntry` and `AuditAction` types. `record` is the sink registered with it.
- **`src/infrastructure/adapters/logger.ts`**: `record` logs a warning on a failed write.
- **`src/infrastructure/persistence/create-repository.ts` and `src/infrastructure/persistence/search.ts`**: provide the `PaginatedResult` and `PaginatedMeta` types.
- **`src/domain-primitives/time.ts`**: `DAY_MS` is used to compute the window start.
- **`src/modules/audit-logs/module.ts`**: registers `record` as the sink and calls `setStaffReadPurposes` from `onRegistered`.
- **`src/modules/audit-logs/controllers/get-audit.ts`, `src/modules/audit-logs/controllers/get-account-consultations.ts`**: the HTTP entry points that call into the service. The incident test in `src/modules/audit-logs/tests/integration/incidents.test.ts` exercises it.
- **`src/modules/audit-logs/index.ts`**: presumably the module's public surface. The file content doesn't show what it exports.

## Notes
- The error handling is deliberately asymmetric. `record` swallows failures so that a Mongo error can't turn a rejected request into a 500. Read paths surface failures.
- `findOwnAuditEntries` and the consultation queries are scoped to the requesting user. `userId` comes from the caller's session, never from a parameter.
- `staffReadPurposes` is module-level mutable state. It both translates actions into purposes and defines which actions count as consultations (the query uses its keys).
- The consultation window equals the audit retention period. Retention is not extended to answer the request.
- `security.unauthorized` is not stored, so 401s never appear in the incident view.
>>>>>>> core
