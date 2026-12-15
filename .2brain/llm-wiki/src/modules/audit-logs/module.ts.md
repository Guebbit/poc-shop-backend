---
source: src/modules/audit-logs/module.ts
source_sha256: 458d6e00e42c7b3f88b8a366ae59fd1d84662b96b09b80a26f505c2abd93a0f7
context_sha256: d2e4424263187044e6f819f87bd1fa560e5544f380d6d6e90cf4285b2496791d
generated_at: 2026-12-14T12:13:32.642769+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/module.ts

## Purpose
Manifest entry for the `audit-logs` module, which provides the queryable audit trail (who did what, kept for a retention window enforced by a TTL index on the collection). It wires the module's routes, config, locales and personal-data exporters into the kernel, and installs the persistence sink for audit events when the module is registered.

## Key elements
- **`onRegistered(modules)`**: runs once the module is known to be enabled. It calls `registerAuditSink(auditLogService.record)` and `setStaffReadPurposes(resolveStaffReadPurposes(modules))`. The second call collects every enabled module's staff-read purposes for the consultations section of a data export.
- **Default export (`AppModule`, `satisfies AppModule`)**:
  - `name: 'audit-logs'`
  - `mounts`: `router` at `/audit` and `accountRouter` at `/account`
  - `config`: `[auditLogsConfig.slice]`
  - `onRegistered`
  - `locales`: the `locales` directory next to the file
  - `personalData`: two export sections. `auditLog` uses `findOwnAuditEntries(userId)`. `consultations` uses `findConsultationsOf(userId)`.

## Relationships
- `@kernel/registry` (`src/kernel/registry.ts`): supplies the `AppModule` type and `resolveStaffReadPurposes`.
- `@infrastructure/observability/audit` (`src/infrastructure/observability/audit.ts`): `registerAuditSink` makes this module the sink for `emitAuditEvent` calls.
- `./service`: provides `auditLogService` (`record`, `findOwnAuditEntries`, `findConsultationsOf`) and `setStaffReadPurposes`.
- `./routes` and `./account-routes`: supply the two mounted routers.
- `./config`: supplies the config slice.
- `module.yaml`: the module's declarative manifest sits beside this file. The `api-keys` module's `module.yaml` is also a graph neighbor, but this file shows no direct interaction with it.

## Notes
- Nothing imports this module for its write side. Call sites use `@infrastructure/observability/audit`. The sink is fire-and-forget, so removing the module only stops persistence.
- The sink is installed in `onRegistered`, not at import time or in `app.ts`. This way a type import or a test importing the file does not start persisting audit rows.
- Retention is a TTL index defined in `./model`, not in code. Changing the window requires no TypeScript changes.
- The module header describes three readers of the same collection:
  - `GET /audit`, gated on `read:AuditLog`, for a tenant's own staff.
  - `GET /observability/audit`, in the `observability` module, for the platform operator across all tenants.
  - `GET /account/consultations`, for the person. It shows only that staff opened their data, not who did.
- See `docs/modules/audit-logs.md` for why one collection serves all three readers.
