---
source: src/modules/audit-logs/routes.ts
source_sha256: e757ab52855cf2fe61a83d37e30c8f3b7551ce19488c6b49869a469b6813b7b6
context_sha256: 48566309590b061d99a2c7980f2879e01d4fd7cabb8f99dd9c085b0081bd2c7b
generated_at: 2026-12-14T12:14:13.909254+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/routes.ts

## Purpose
Defines the `/audit` Express router for the audit-logs module. It exposes a single read-only endpoint for a tenant's own action history. Access goes to roles holding the `read:AuditLog` permission, not to the platform operator.

## Key elements
- `router`: the exported Express `Router`.
- Router-level guard: `router.use(getAuth, isAuthOrCredential, requirePermission('read', 'AuditLog'))`. It applies to every route on the router.
- `GET /` (mounted as `GET /audit`): handled by `getAudit`.

## Relationships
- `src/kernel/middlewares/authorizations.ts`: supplies `getAuth`, `isAuthOrCredential` and `requirePermission`, which make up the guard chain.
- `src/modules/audit-logs/controllers/get-audit.ts`: supplies the `getAudit` handler bound to `GET /`.
- `src/modules/audit-logs/module.ts`: a graph neighbor. The `router` export is presumably mounted there under `/audit`, but this file doesn't show that.

## Notes
- `isAuthOrCredential` lets machine callers through, such as a compliance or SIEM integration using a tenant credential that holds `read:AuditLog`. Interactive users are allowed as well.
- The guard is applied router-wide with `router.use`, so it covers the whole router rather than a single route.
- The controller does not read `authContext`.
- Any route added to this router inherits the `read:AuditLog` requirement.
- See `docs/modules/audit-logs.md#the-pipeline` for more.
