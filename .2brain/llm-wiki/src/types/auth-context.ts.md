---
source: src/types/auth-context.ts
source_sha256: 5dc5667b817272e45cc20d99e661c672607c71453e005df2ce5d57c512a01992
context_sha256: a9298612719a8d992cdfef967da92ecb404636b8576e7c843e4999157bc5ccd1
generated_at: 2026-12-14T15:15:02.717864+00:00
model: claude-code:claude-sonnet-5-5
---

# src/types/auth-context.ts

## Purpose
Type-only module defining who is making a request (`AuthContext`), what an authorization rule may safely read about them (`Caller`), and what a service learns about the request that carried them (`CallerContext`). It decouples controllers, middleware and the `@kernel` resolver port from Mongoose `UserDocument` internals. Functions that build a `CallerContext` from a live request (`callerContextOf`/`tenantCallerContextOf`) live in `src/infrastructure/http/request.ts`, not here.

## Key elements
- **`AUTHORIZATION_SCOPES` / `AuthorizationScope`**: re-exported from `@api/permission-vocabulary`. They are generated from the `scopes:` of `shared/authorization-keys.generated.yaml`, which is the only place scopes are spelled.
- **`AuthContext`**: the resolved caller, used as both the kernel resolver's answer and the request-threaded DTO. Fields:
  - `id`, `email`, `username`, `tenantId`, optional `imageUrl`.
  - `roles: { tenant: string | null; platform: string | null }`, one role name per scope.
  - `authTime` (epoch seconds) and `amr` (RFC 8176 values), both taken from the session token.
  - `twoFactorArmed`, `authenticatorArmed` and `verified`, all read fresh on each request.
  - optional `analyticsConsent`.
  - optional `sessionClock`.
- **`SessionClock`**: holds `lastActiveAt` and `startedAt`, the two stamps that session idle and lifetime countdowns run from.
- **`Caller`**: the union `TenantCaller | PlatformCaller`, discriminated on `scope`.
  - **`TenantCaller`**: `scope: 'tenant'`, `tenantId: string`, optional `id`, `permissions`, `unrestricted` and `system`.
  - **`PlatformCaller`**: `scope: 'platform'`, `tenantId: null`, with the same other fields.
  - `unrestricted` means the caller holds every key the scope declares. `system` marks `SYSTEM_ACTOR`.
- **`CallerContext`**: what a service needs to know about the request.
  - `caller`, always in tenant scope.
  - optional `actorRoleName`, `actorCredentialId`, `ip`, `userAgent`, `host`, `requestId`, `clientRequestId`.
  - a `locale` field, documented as the fallback language negotiated from `Accept-Language`. The file content is cut off partway through its description, so any further fields are not covered here.

## Relationships
- `src/kernel/permissions.ts`: its `callerForSubject` turns an `AuthContext`'s two role names into exactly one `Caller` per key. `keysInScope`, `callerInScope`, `audienceOf` and `holdsEveryDeclaredRule` are referenced in comments as consumers or producers of these fields.
- `src/infrastructure/http/request.ts`: builds `CallerContext` via `callerContextOf`/`tenantCallerContextOf`. Its `STRANGER` value is referenced for the case where no role resolved.
- Observability modules (`src/infrastructure/observability/audit.ts`, `src/infrastructure/observability/analytics/index.ts`): read `CallerContext`. The audit trail uses `actorRole`, `actorRoleName` and `actorCredentialId`. `emitAnalyticsEvent` has its own consent gate that uses `analyticsConsent`.
- `src/kernel/authentication.ts` and `src/kernel/middlewares/authorizations.ts`: sit at the resolver and guard layer these types serve. `requireFreshAuth` reads `authTime`.

## Notes
- `Caller` is the fail-closed design. `scope` and `permissions` are required, and an anonymous request is a value built with `anonymousCaller()`, not an absent one.
- Narrowing on `scope` proves `tenantId` is `string` or `null` without runtime checks.
- `tenantId` comes from the account, never from a request parameter.
- Role names are renameable data. Decisions are made from permission keys, never from `roles` directly.
- `unrestricted` and `system` are computed once on the caller. The reason given is that `infrastructure` may not import from `kernel` (see `eslint.config.ts`).
- `CallerContext` is passed explicitly rather than read from `AsyncLocalStorage`, so a missing one is a compile error.
