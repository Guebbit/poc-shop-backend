---
source: src/infrastructure/observability/security-events.ts
source_sha256: 291503cc3f8ec2013e6f2c085d4fbf844590905259302aebd1a46f0153175a8f
context_sha256: 3479931a8d68a98f717ec674114a4a3a8a294a94bf1ae7e015f32964af860b3c
generated_at: 2026-12-14T11:10:38.413877+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/security-events.ts

## Purpose
Defines the `security.*` audit actions that name an attack, each paired with a Prometheus counter. The audit entry serves as the evidence, and the counter gives alert rules something to watch. Both are emitted together so the log and the metric can't disagree on how many events occurred.

## Key elements
- `securityEventsTotal`: a `prom-client` `Counter` of attacks on a credential, labelled by `event`. The label is the audit action string and is bounded by `SecurityEventAction`, never by request data.
- `staleCredentialsTotal`: a `Counter` for credentials a customer plausibly still holds that were refused. These are expired or revoked sessions and keys, and keys of a suspended minter. It is a counter and a log line only, with no stored audit row.
- `SecurityEventAction`: a type, the `security.*` subset of `AuditAction`. It covers the guards' own actions plus any a module declares and registers.
- `registerSecurityEvents(actions)`: sets each action's `securityEventsTotal` series to 0 with `inc({ event }, 0)`. This lets an `increase()` alert see the first event after a restart. Modules that record an attack call it from their own `audit.ts`.
- `recordSecurityEvent(context, action, metadata?)`: increments `securityEventsTotal` for the action and calls `recordAudit` with `actorUserId` and `actorRole` set to `'anonymous'` and `outcome: 'failure'`. Optional `metadata` is included when provided.

## Relationships
- `src/infrastructure/observability/audit.ts`: supplies `recordAudit`, `coreAuditActions` and the `AuditAction` type.
- `src/infrastructure/observability/metrics-registry.ts`: provides `metricsRegistry`, where both counters are registered.
- `src/infrastructure/observability/metric-config.ts`: `counterConfig` builds each counter's definition from the generated infrastructure metric data.
- `src/types/index.ts` (`CallerContext`, imported as `@types`): the caller context passed to `recordSecurityEvent`.
- Per-module `audit.ts` files (`src/modules/payments/audit.ts`, `src/modules/observability/audit.ts`) are the intended callers of `registerSecurityEvents` for module-declared actions.
- `src/kernel/middlewares/authorizations.ts` is related through the dependency graph. The file itself only describes guards in general terms.
- Tests: `tests/integration/security-events.test.ts` and `tests/unit/kernel/authorizations.test.ts`.

## Notes
- At import time, the module pre-registers three core actions at zero: `SECURITY_TOKEN_INVALID_SIGNATURE`, `SECURITY_TOKEN_MALFORMED` and `SECURITY_API_KEY_REVOKED`.
- An action must be registered through `registerSecurityEvents` before it's passed to `recordSecurityEvent`. Otherwise its series won't exist at zero after a restart.
- Events are always recorded as an anonymous actor with a failure outcome, so this is not suited to authenticated-user events.
- The reason given for not storing stale-credential rows is that the front-end token expires every few minutes, so a row each would be noise.
