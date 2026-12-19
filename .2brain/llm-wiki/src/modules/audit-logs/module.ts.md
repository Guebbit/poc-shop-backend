---
source: src/modules/audit-logs/module.ts
source_sha256: 458d6e00e42c7b3f88b8a366ae59fd1d84662b96b09b80a26f505c2abd93a0f7
context_sha256: f5e2fe180f870629f45b14a707debc783eafb2dfe8e6e37515ed05f713d459ee
generated_at: 2026-12-19T11:21:08.458417+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/module.ts

## Purpose
Manifest entry for the `audit-logs` module, the queryable audit trail (who did what, kept for the retention window). It declares the module's routes, config, locales and personal-data exports. It also installs the persistence sink for audit events once the module is known to be enabled.

## Key elements
- **Default export** (`satisfies AppModule`): the module manifest.
  - `name: 'audit-logs'`
  - `mounts`: `router` at `/audit` and `accountRouter` at `/account`.
  - `config`: `[auditLogsConfig.slice]`.
  - `locales`: the `locales` directory next to the file.
  - `personalData`: two data-export sections.
    - `auditLog` calls `auditLogService.findOwnAuditEntries(subject.userId)`.
    - `consultations` calls `auditLogService.findConsultationsOf(subject.userId)`.
- **`onRegistered(modules)`**: registry hook that does two things.
  - Calls `registerAuditSink(auditLogService.record)` to make the service the audit sink.
  - Calls `setStaffReadPurposes(resolveStaffReadPurposes(modules))` to collect the staff-read purposes of every enabled module. The consultations section of a data export uses them.

## Relationships
- `@infrastructure/observability/audit` (`src/infrastructure/observability/audit.ts`): provides `registerAuditSink`. Call sites of `emitAuditEvent` talk to it, not to this module.
- `@kernel/registry` (`src/kernel/registry.ts`): provides the `AppModule` type and `resolveStaffReadPurposes`. The registry calls `onRegistered` with the enabled modules.
- `./service`: provides `auditLogService` (`record`, `findOwnAuditEntries`, `findConsultationsOf`) and `setStaffReadPurposes`.
- `./routes`: the `router` mounted at `/audit`. Per the header, it serves `GET /audit` and is gated on `read:AuditLog`.
- `./account-routes`: the `accountRouter` mounted at `/account`. Per the header, it serves `GET /account/consultations`.
- `./config`: provides `auditLogsConfig`, whose `.slice` is registered as config.
- `src/modules/observability/module.ts`: a separate module that serves the operator-wide `GET /observability/audit` over the same collection.

## Notes
- The sink is installed in `onRegistered`, not at import time or in `app.ts`. Importing the file, for example from a test or for a type, therefore doesn't start persisting audit rows.
- Persistence is fire-and-forget. Removing the module just stops audit persistence.
- Retention is a TTL index on the collection (see `./model`), not code. Changing the window needs no TypeScript change.
- One collection serves three readers: tenant staff, the platform operator, and the data subject. The subject sees only that staff opened their data, never who. Rationale is in `docs/modules/audit-logs.md`.
