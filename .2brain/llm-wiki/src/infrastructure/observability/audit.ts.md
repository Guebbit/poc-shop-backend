---
source: src/infrastructure/observability/audit.ts
source_sha256: 6afeaeba534c9772522a6f3e7a04c10f51add4c1bd187d5cd020a694e5cc57b7
context_sha256: e3d5b1ef13ccf469de3d749923a2cb820a79a94f35835d4933de51abbbb79d71
generated_at: 2026-12-14T11:08:46.419925+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/audit.ts

## Purpose
Defines the audit trail: the "who did what to which resource, and did it work" record. It is kept separate from application logging. Entries go to a dedicated always-on `auditLogger` with a stable, machine-readable field set. The file owns the event types and vocabularies, the emit path, and a port for persisting entries. It sits in `infrastructure`, so it cannot import modules or kernel code.

## Key elements
- **`coreAuditActions`** – re-exported from `./audit-actions.generated`. These are the app-level actions emitted by guards for requests refused before any domain saw them. The list comes from `shared/rules/audit-actions.yaml`. Domain actions live in each module's own `audit.ts`.
- **`AuditActionMap` / `AuditAction`** – an interface extended per module through declaration merging. It always contains `app` (the core actions). `AuditAction` is the union of every value in the map, so deleting a module removes its actions from the union.
- **`AUDIT_ACTOR_ROLES`, `AUDIT_OUTCOMES`, `AUDIT_LEVELS`** – const tuples (`admin|user|anonymous|system`, `success|failure`, `info|warn`) with derived types `AuditActorRole`, `AuditOutcome` and `AuditLevel`. They are kept equal to the audit-trail contract's enums.
- **`AuditEvent`** – the entry shape, in camelCase. Fields:
  - Required: `actorUserId` (`'unknown'` if unresolved), `actorRole`, `actorScope`, `action`, `outcome`.
  - Optional: `actorRoleName`, `actorCredentialId`, `ip`, `userAgent`, `requestId`, `traceId`, `targetType`, `targetId`, `subjectId`, `metadata`.
- **`AuditEntry`** – `AuditEvent` plus `timestamp` and `level`, both added at emit time.
- **`AuditSink` / `registerAuditSink(sink)`** – a port for persistence. The storing module installs it in `onRegistered`. A sink must be fire-and-forget and must never throw or reject.
- **`emitAuditEvent(event)`** – writes the log line through the internal `logAuditEvent`, then passes the entry to the sink if one is registered. A throwing sink is caught and logged as `audit.sink.failed`.
- **`extractRequestContext(context)`** – takes a `CallerContext` and returns `ip`, `userAgent`, `requestId` and `traceId`. The trace id comes from `getActiveSpanContext()`.
- The file also documents a function that resolves the actor role from the caller context. Its implementation is past the visible portion of the file.

## Relationships
- **`src/infrastructure/adapters/logger.ts`** – supplies `auditLogger` and `redactCredentials`. The logger's `semanticNamesFormat` renames fields to OpenTelemetry names in the log line only.
- **`src/infrastructure/observability/span-context.ts`** – `getActiveSpanContext()` provides the `traceId`.
- **`scripts/docs/generate-audit-actions.ts`** – the generator script related to the generated action list that `coreAuditActions` is re-exported from.
- **Types `AuthorizationScope` and `CallerContext`** – imported from `@types`.
- **Sink implementation** – supplied at boot by the module that stores the audit trail. The file does not import it.
- **Role resolution** – the docblock says it reads the `unrestricted` and `system` flags computed in the kernel and carried on the caller context, rather than re-deriving them.
- **Guard/observability neighbors** – `src/infrastructure/http/middlewares/origin.ts`, `src/infrastructure/http/middlewares/rate-limit.ts`, `src/infrastructure/observability/forbidden.ts`, `src/infrastructure/observability/security-events.ts` and `src/kernel/middlewares/authorizations.ts` are likely callers. The docblocks say guards emit the core actions and that `requirePermissionGuard` overrides `actorScope`.
- **Other neighbors** – `src/kernel/registry.ts`, `src/kernel/staff-read.ts`, `src/modules/access/services/role-audit.ts`, `src/modules/account/services/account-deletion.ts`, `src/modules/account/services/email-change.ts`, `src/modules/account/services/caller.ts` and `src/modules/access/tests/integration/access.test.ts` are listed as graph neighbors. Their exact usage is not visible in the shown content.

## Notes
- The log line is always written. Persistence is optional, and having no registered sink is a supported state (unit tests, queue workers).
- The log level mirrors the outcome: `failure` gives `warn`, `success` gives `info`. This lets alerts on `level: warn` catch denials without knowing the action vocabulary.
- Credentials in `metadata` are scrubbed once, so the log line and the stored row match. Personal fields stay raw in the row, and the logger's own pipeline handles them in the log line.
- `actorScope` defaults to `context.caller.scope`, which is always tenant scope. Platform-key checks must pass the resolved scope explicitly, or platform refusals will record as tenant ones.
- `ip` is the proxy address unless Express `trust proxy` is configured.
- `actorRole` records the privilege at action time, so later role changes can't rewrite history. `system` marks background jobs and is kept distinct from `admin`.
