---
source: src/kernel/middlewares/authorizations.ts
source_sha256: 3d8259a45ce6ab130792b259cb2e104a17bbc0ae5ceb59e91bf09de29805c421
context_sha256: 577c65f82d5750119e041be5e432bb66cf95b6cb3710506201168b2d1cb25e99
generated_at: 2026-12-14T11:20:29.286489+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/middlewares/authorizations.ts

## Purpose
Express guards built on the credential resolver in `src/kernel/authentication.ts`. They populate the request's auth state, reject unauthenticated or unauthorized callers, and gate sensitive actions on how recently the caller re-authenticated. Every rejection from the identity guards is audited or logged before the response is sent. Guards take an action and a subject, never a role name. `assertDeclared` rejects an undeclared rule, so a typo at a mount point fails at boot.

## Key elements
- `getAuth`: populates `request.authContext` when a token is present. In `cookie` session mode it also accepts the session cookie.
- `isAuth`: rejects when the credential is missing.
- `requirePermission`: rejects when the caller's role does not hold the given rule. A rule's `deniedCode` can override the default `FORBIDDEN` code.
- `requirePermissionViaCookie`: the SSE-only variant. It authenticates by session cookie instead of an `Authorization` header.
- `requireFreshAuth` / `requireFreshAuthWhen`: gate an already-authenticated caller on how recently they proved their identity.
- `getTokenBearer`: exported helper that reads the bearer token from the `Authorization` header via `bearerOf`.
- `errorLocaleKeyFor`: maps an error code to a locale key, e.g. `EMAIL_NOT_VERIFIED` becomes `generic.error-email-not-verified`.
- `refusalFields` / `auditRefusal` / `logRefusal`: build refusal audit fields with the route and method added. `auditRefusal` stores a row plus a log line. `logRefusal` writes the log line only, for routine refusals such as no credential or a stale one.
- `securityActionFor` / `noteMiss`: classify a resolver miss. `invalid_signature`, `malformed`, and a revoked API key map to security actions. Stale credentials only increment `staleCredentialsTotal` and write a log line.
- `applySession`: copies the resolved user fields onto `request.authContext`. It also sets `request.sessionVia` (`bearer` or `cookie`) and `request.caller` via `callerInScope(..., 'tenant')`.
- `resolveOptionsOf`: a `Session-Passive: true` header marks a request as passive. It can only make a session look more idle.
- `continueWithSession`: runs a resolution, records misses, sets `sessionIdle` on an `idle` miss, applies the session, and forwards errors to `next`.
- `takesNoSignIn`: checks the generated `OPERATION_ROUTES` table for operations whose contract says `security: []`. Those are exempt from refusal.
- The 401 helpers: the visible portion references a bearer-refusal path (RFC 6750) and `refuseInvalidApiKey`. An idle staff session answers `SESSION_IDLE`.

## Relationships
- `src/kernel/authentication.ts`: supplies `resolveBearer`, `resolveCookie`, `resolveCredential`, `watchCookie`, `clearDeadSessionCookie`, `cookieAuthenticatesRequests`, `API_KEY_TOKEN_PREFIX`, and the `Resolution` / `ResolveMissReason` types.
- `src/kernel/ability.ts`: imports `holds`.
- `src/kernel/config.ts`: supplies `reauthWindowSeconds` for the fresh-auth checks.
- `src/infrastructure/observability/audit.ts`: `recordAudit`, `recordAuditLine`, `coreAuditActions`, `buildAuditEvent`.
- `src/infrastructure/observability/security-events.ts`: `recordSecurityEvent` and the `staleCredentialsTotal` metric.
- `src/infrastructure/http/response.ts`: `rejectResponse` builds the error responses.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the audit caller context.
- `src/infrastructure/http/middlewares/rate-limit.ts`: `apiKeyLimiter`.
- `src/infrastructure/http/middlewares/origin.ts`: `requireAllowedOrigin`.
- `src/infrastructure/i18n/index.ts`: `t` localizes the error messages.
- `src/infrastructure/adapters/logger.ts`: `logger`.
- Docs: `docs/understand/defences/authentication.md`, `docs/understand/defences/http-and-caches.md` and `docs/understand/defences/real-time.md` cover these defences.

## Notes
- `noteMiss` sets `request.refusalLogged = true`, so the 401 that follows does not log the refusal a second time.
- The resolver's `credentialId` goes into the audit context as `actorCredentialId` and never onto `request`. Putting it on `request` would key a rate limiter on it.
- Stale credentials (expired or revoked sessions, idle sessions, suspended keys) are a counter and a log line only. Anyone can send them at any rate, so a stored row each would be a write the caller chooses.
- Rules are code declared beside the routes. A role is data a deployment may edit.
