---
source: tests/unit/kernel/step-up.test.ts
source_sha256: 47287f69857cffb3dd2cc2c53c53f0eecccaa496085d84782c87f714f309410a
context_sha256: 1e72e7e6b3f51885d00a552c7fed58b962109f1bb88604461175bde3e32cd714
generated_at: 2026-12-14T16:33:42.057564+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/step-up.test.ts

## Purpose
Unit tests for key-driven step-up authentication. `requirePermission` reads a `stepUp` demand from the generated authorization keys (`shared/authorization-keys.generated.yaml`), not from the route. The file asserts two properties: callers who could never take the action are refused (403) before being challenged, and every challenge that is demanded is audited. It requires the `users` module (`// requires-module: users`).

## Key elements
- `emitAuditEvent` / `logAuditLine`: `jest.fn()` spies for the stored-row audit emitter and the log-only emitter.
- `jest.mock('@infrastructure/observability/audit')`: keeps the real module but overrides `emitAuditEvent`. It also reroutes `recordAudit` (to `emitAuditEvent`) and `recordAuditLine` (to `logAuditLine`), each via `actual.buildAuditEvent`. The real `recordAudit` closes over its own module's `emitAuditEvent`, so the override alone would not catch it.
- `NOW()`: current epoch seconds, matching token claim format.
- `makeRequest(context)`: builds a stub `Request` with `authContext`, a tenant-scoped `caller`, path `/users/u1`, method `DELETE`.
- `makeResponse`: alias of `makeResponseStub`.
- `auditedReason()`: reads `metadata.reason` from the first `emitAuditEvent` call.
- Test groups:
  - **A key that demands step-up** (`delete:User`):
    - a fresh admin passes to `next`;
    - a day-old session gets 401, not 403;
    - the `NODE_REAUTH_TIME_CRITICAL` override (60) is read per request, and the error `details` carry `{ maxAge: 60 }`;
    - the challenge sets a `WWW-Authenticate` header containing `insufficient_user_authentication` and an envelope code `REAUTH_REQUIRED`;
    - the audit records `security.reauth_required` with `outcome: 'failure'` and metadata `permission: 'delete:User'`, `tier: 'critical'`;
    - a customer without the key gets 403 and a `security.forbidden` audit.
  - **A key that does not demand step-up** (`update:User`): an admin with `authTime: 0` passes through.
  - **`requireFreshAuth` with no session**:
    - a request with an API key (`credentialId`) gets 403 `FORBIDDEN`, audited with reason `credential_cannot_step_up`;
    - a request with no caller gets 401, is logged via `logAuditLine` only (no stored row), and `next` is not called.

## Relationships
- `src/kernel/middlewares/authorizations.ts`: the code under test (`requirePermission`, `requireFreshAuth`).
- `src/kernel/permissions.ts`: provides `callerInScope`, used to build the `caller` on stub requests.
- `src/types/auth-context.ts` / `src/types/index.ts`: the `AuthContext` type imported from `@types`.
- `tests/support/callers.ts`: `asAdmin` / `asCustomer` fixtures. It is imported by relative path, while the other support modules use the `@tests/*` alias.
- `tests/support/express.ts`: `makeResponseStub`.
- `tests/support/stub.ts`: `asStub` for typing partial stubs as `Request` / `NextFunction`.
- `tests/support/environment.ts`: `withEnvironmentOverrides` for the per-request tier-window test.

## Notes
- `beforeEach` clears only `emitAuditEvent`, not `logAuditLine`. The single `logAuditLine` assertion relies on being its first call in the file.
- The `withEnvironmentOverrides` test callback returns `Promise.resolve()`.
- `authTime` is carried straight from the token claim, never derived. `authTime: 0` stands for a maximally stale session.
- The comments say 401 is used because it names the client's next move. 403 is used for callers without the key so that the challenge doesn't reveal permission-model facts they haven't earned.
