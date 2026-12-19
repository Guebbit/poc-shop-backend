---
source: src/kernel/middlewares/authorizations.ts
source_sha256: 3d8259a45ce6ab130792b259cb2e104a17bbc0ae5ceb59e91bf09de29805c421
context_sha256: 99e161255afba4075dd481aa7cf46fc94dc09a53cd0626e84bfad577c8095b67
generated_at: 2026-12-19T11:07:41.164284+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/middlewares/authorizations.ts

## Purpose
Express guards built on the credential resolver in `@kernel/authentication`. They populate the caller's identity on the request, reject unauthenticated or unauthorized callers, and gate sensitive actions on how recently the caller re-authenticated. Every rejection from the identity guards is audited or logged before the response is sent, so a denied request leaves a trail. Guards take an action and a subject, never a role name. Rules are declared in code beside the routes, and `assertDeclared` refuses a rule no module owns, so a typo in a mount fails at boot.

## Key elements
Per the module docs, the file provides these guards. Only the first few are fully visible in the excerpt.
- `getAuth`: populates `request.authContext` when a token is present. In `cookie` session mode it also accepts the session cookie.
- `isAuth`: rejects when no credential is present.
- `requirePermission`: rejects when the caller's role does not hold a given rule. Its default error code is `FORBIDDEN`. A rule's `deniedCode` can override it.
- `requirePermissionViaCookie`: the SSE-only variant. It authenticates by session cookie instead of an `Authorization` header.
- `requireFreshAuth` / `requireFreshAuthWhen`: gate an already-authenticated caller on how recently they proved their identity.
- `getTokenBearer(request)`: exported helper. It returns the bearer token from the `Authorization` header, or `undefined`.
- Internal helpers:
  - `errorLocaleKeyFor(code)` maps an error code to a locale key, e.g. `EMAIL_NOT_VERIFIED` becomes `generic.error-email-not-verified`.
  - `refusalFields`, `auditRefusal` and `logRefusal` build refusal audit fields. `auditRefusal` stores a row. `logRefusal` writes a log line only. Both add the route and method.
  - `securityActionFor` and `noteMiss` classify and record a credential the resolver refused (see Notes).
  - `applySession` copies the resolved user onto `request.authContext`, sets `request.sessionVia` (`'bearer'` or `'cookie'`), and sets `request.caller` via `callerInScope(..., 'tenant')`.
  - `resolveOptionsOf` reads the `Session-Passive: true` header into `ResolveOptions.passive`.
  - `continueWithSession` runs the resolution promise and applies the session. It also handles misses and passes failures to `next`.
  - `takesNoSignIn` checks `OPERATION_ROUTES` to see whether the contract marks the operation as open (`security: []`).

## Relationships
- `src/kernel/authentication.ts`: supplies `resolveBearer`, `resolveCookie`, `watchCookie`, `clearDeadSessionCookie`, `resolveCredential`, `cookieAuthenticatesRequests`, `API_KEY_TOKEN_PREFIX` and the `Resolution` / `ResolveMissReason` types.
- `src/kernel/cookies.ts`: `bearerOf` and `readSessionCookie` read the credential from the header or cookie.
- `src/kernel/permissions.ts`: provides `assertDeclared`, `callerForSubject`, `callerInScope`, `ruleId`, `staffRoleWithheld` and the `StepUpTier` and related types.
- `src/kernel/ability.ts`: provides `holds`.
- `src/kernel/config.ts`: provides `reauthWindowSeconds` for the fresh-auth guards.
- `src/infrastructure/observability/audit.ts`: `recordAudit`, `recordAuditLine`, `coreAuditActions` and `buildAuditEvent` record refusals.
- `src/infrastructure/observability/security-events.ts`: `recordSecurityEvent` and the `staleCredentialsTotal` counter record attack-like and stale credentials.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the audit caller context.
- `src/infrastructure/http/response.ts`: `rejectResponse` builds the rejection responses.
- `src/infrastructure/i18n` (`index.ts`, `context.ts`): `t` localizes error messages.
- `src/infrastructure/adapters/logger.ts`: `logger`.
- `src/infrastructure/http/middlewares/rate-limit.ts`: `apiKeyLimiter` is imported here.
- `src/infrastructure/http/middlewares/origin.ts`: `requireAllowedOrigin` is imported here.
- `src/modules/account/routes.ts`: a graph neighbor. The visible portion of this file shows no direct interaction.

## Notes
- A credential the resolver refuses is audited as a stored row only when it names an attack: `invalid_signature`, `malformed`, or a revoked `sk_` API key. Expired, revoked-session, idle or suspended-key credentials only increment `staleCredentialsTotal` and write a log line. Anyone can send these at any rate, and a row each would be a write the caller chooses.
- `noteMiss` sets `request.refusalLogged` so the following 401 does not log the same refusal again. It sets `request.sessionIdle` on an `idle` miss. The credential id goes into the audit context, never onto `request`, because that would key a limiter on it.
- `Session-Passive` can only make a session look more idle, so there is nothing to forge.
- `takesNoSignIn` reads the generated `OPERATION_ROUTES` table. A request that matches no contract operation is not treated as open. `HEAD` is treated as `GET`.
- The module docs say a bad bearer is refused with a 401 (RFC 6750 §3.1), and an idle staff session answers `SESSION_IDLE`. Operations that take no sign-in are not refused.
