---
source: src/kernel/authentication.ts
source_sha256: e35cb261c41d9ac0c001bb4edf89fd2700cca7e71ca67da951ad6dee913767c7
context_sha256: fdc320def58408b7c8bc4c89f84bba9683c012c3b5e396ff3adc281b02f07583
generated_at: 2026-12-14T11:19:29.956328+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/authentication.ts

## Purpose
Declares the kernel's authentication ports and the registry that holds them. A sign-in module supplies an `AuthResolver` (session credential to user), and an optional credential module supplies a `CredentialResolver` (`sk_…` machine keys). Each registers its implementation at boot. The kernel only knows where a credential travels on the request, and the modules know what the credential is.

Every resolve call returns one of three outcomes:
- **Miss:** resolves `{ miss: reason }` for a malformed, expired, wrongly signed or revoked token.
- **Nobody:** resolves `{ ok: undefined }` when the token verified but the user no longer exists.
- **Failure:** rejects, for example when Mongo or Redis is unreachable. The guard hands this to the global error handler.

The guard answers a miss and "nobody" with the same 401, so callers cannot tell a bad token from a deleted account. The miss reason is what the guard counts and audits.

## Key elements
- `AuthResolver` is the sign-in port. It has these members:
  - `fromBearer` and `fromCookie` resolve a token to `Resolution<AuthContext | undefined>`.
  - `watchCookie` resolves a cookie for an SSE stream.
  - `cookieAuthenticates()` says whether the cookie authenticates every route or only the two SSE streams.
  - `clearDeadCookie(response)` clears a cookie the resolver refused.
- `StreamWatch` is what an SSE stream holds. It has the current `context` and a `recheck()` that keeps answering "who is this, still?" for as long as the session family lives, across credential rotation.
- `CredentialResolver` is the port for machine credentials. Its `fromBearerToken` returns a `ResolvedCredential`, which is a `Caller` already floored to the credential's permissions plus a `credentialId` for the audit trail.
- `registerAuthResolver` and `registerCredentialResolver` install the implementations, normally from the owning module's `onRegistered`.
  - Registering the same object again is a no-op.
  - Registering a different object throws.
- Thin wrappers that delegate to the registered resolver: `resolveBearer`, `resolveCookie`, `watchCookie`, `clearDeadSessionCookie`, `cookieAuthenticatesRequests` and `resolveCredential`.
- `SESSION_TOKEN_PREFIX` (`'ses_'`) and `API_KEY_TOKEN_PREFIX` (`'sk_'`) are the plain-string prefixes the dispatch tests. Neither can collide with a JWT, which starts with `eyJ`.
- It re-exports the `Resolution` and `ResolveMissReason` types from `@types`.

## Relationships
The neighbors fall into three groups. This file imports only types from `@types` and `express`, and the neighbor interactions below are inferred from their location and the port's design.
- **Account session implementation.** `src/modules/account/module.ts` and the `session/` files (`resolver.ts`, `cookie-strategy.ts`, `jwt-strategy.ts`, `jwt.ts`, `strategy.ts`, `session-id.ts`, `family-liveness.ts`) are the likely home of the `AuthResolver`. The resolver is the sign-in side of this port. Session ids use the `ses_` prefix defined here, and the family-liveness logic matches the `StreamWatch` recheck contract. `get-oauth-callback.ts` belongs to the same module.
- **API keys.** `src/modules/api-keys/module.ts`, `credentials.ts` and `src/modules/api-keys/services/resolver.ts` are the likely home of the `CredentialResolver` for `sk_` keys.
- **Consumers.** `src/kernel/middlewares/authorizations.ts` is the guard that dispatches on the token prefixes and calls the `resolve*` wrappers.

## Notes
- The registries are module-level mutable state (`let resolver`, `let credentialResolver`). Registration is a boot-time, once-per-build action.
- With no sign-in module registered, bearer, cookie and watch resolution return a `malformed` miss. A build without one therefore sees guests rather than errors. `cookieAuthenticatesRequests()` returns `false`.
- With no credential module registered, `resolveCredential` also returns a `malformed` miss. A credential module can be deleted from a build, but a sign-in module is treated as load-bearing.
- The resolve wrappers start with `Promise.resolve().then(...)`. A synchronous throw from a resolver therefore becomes a rejection rather than escaping the caller.
- `registerCredentialResolver` throws the message `'two sign-in modules installed'`, the same text as `registerAuthResolver`, even though it concerns credential modules.
- The prefix dispatch lives in the kernel because choosing between the two credential paths is a kernel concern. `getAuth` dispatches on `sk_` alone and never attempts a JWT parse first.
