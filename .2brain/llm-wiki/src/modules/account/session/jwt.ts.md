---
source: src/modules/account/session/jwt.ts
generated_at: 2026-12-19T11:17:06.075889+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/session/jwt.ts

## Purpose
Creates and verifies this application's JWTs (access and refresh) using `jose`. Secrets, key rings, audiences, issuer and TTLs come from `./config`, which owns the policy. This file is where the account module issues and verifies its own tokens, and it reaches the `users` module for stored refresh tokens.

## Key elements
- **`TokenData`**: the claims in every token: `sub`, `auth_time`, `amr`, optional `remember`, and (access tokens only) `sid` and `client_id`.
- **`AccessTokenData`**: `TokenData & { sid: string }`.
- **`FIRST_PARTY_CLIENT_ID`**: the constant `'first-party'`, the only client access tokens are issued to (RFC 9068 requires the claim).
- **`RotatedSession`**: what a rotation returns to the controller: `userId`, `accessToken`, `refreshToken` and `refreshMaxAgeMs`. `refreshMaxAgeMs` is `undefined` for a browser-session login so the cookie stays a session cookie.
- **`TokenRejection`**: an error class carrying a kernel `ResolveMissReason`. It is the one rejection the resolver turns into a `{ miss }` answer. Any other error stays a plain rejection.
- **`carriedClaims`** (internal): copies `sub`, `auth_time`, `amr` and `remember` (only if set) from one token to the next.
- **`TOKEN_TYPE_HEADER`, `AUDIENCE_OF`, `REQUIRED_CLAIMS`** (internal): per-kind `typ` header (`at+jwt` / `rt+jwt`), audience and required registered claims.
- **`rejectionOf`** (internal): maps jose errors to `TokenRejection`:
  - `JWTExpired` becomes `expired`.
  - `JWSSignatureVerificationFailed` becomes `invalid_signature`.
  - A `typ` claim failure or any other `JOSEError` becomes `malformed`.
  - Non-jose errors are rethrown.
- **`carriesTokenClaims`** (internal): a type guard that checks the payload shape after the signature check. An access token must also have a string `sid`.
- **`ringKeyLookup`** (internal): resolves the HMAC key from the `kid` header through `keyForId`. An unknown `kid` is rejected as `invalid_signature`.
- **`verifyAgainstRing`** (internal): runs `jwtVerify` with HS256 pinned, plus `typ`, `iss`, `aud` and `requiredClaims` checks, then the shape guard.
- **`verifyAccessToken(token)`**: a stateless access-token check. It returns `AccessTokenData`.
- **`verifyRefreshWithRow(token)`**: verifies the refresh JWT, then looks up the session row with `sessionRepository.findByHash(hashToken(token))`. It rejects with `revoked` unless the row is live. A rotated-away (superseded) token is refused here, though the rotation itself still reads it.

The rest of the file is not shown in this excerpt. The imports suggest it also handles token minting, rotation and reuse detection.

## Relationships
- **`./config`**: supplies key rings, expiry times, audiences, issuer, rotation grace and reuse-detection window.
- **`./key-ring`**: `keyId` and `keyForId` pick and look up signing keys by `kid`.
- **`@kernel/authentication`**: provides the `ResolveMissReason` type that `TokenRejection` carries.
- **`../repository`**: `sessionRepository` and the `SessionRow` type for stored refresh sessions.
- **`@infrastructure/security/hash-token`**: `hashToken` hashes the refresh token for the DB lookup.
- **`@modules/users/friends/account`**: `accountUserService`, the declared `users` dependency.
- **`./strategy`**: the `SessionSnapshot` type.
- **`../domain/epoch`**: `predatesSessionEpoch`.
- **`./activity`**: `recordActivity`.
- **`./mint-guard`**: `assertProofCurrent` and `assertSecondFactor`.
- **`../services/revocation`**: `revokeFor`.
- **`./auth-context`**: `resolveProof`.
- **`./family-liveness`**: `resolveInLiveFamily`.
- The neighbor files `controllers/get-refresh-token.ts`, `services/refresh.ts` and `session/jwt-strategy.ts` are in the dependency graph. Their exact use of this file is not visible in the shown portion.

## Notes
- `auth_time`, `amr` and `remember` are copied forward on every access mint and rotation, never re-stamped from the clock. Dropping `remember` on rotation would turn a session cookie into a persistent one.
- `sid` and `client_id` are never carried forward. Each access token is stamped from the row it was minted against.
- A refresh token is refused as a bearer even if the two rings share a secret, because `typ` and `aud` are pinned per kind.
- A `kid` that names no current ring member is rejected as `invalid_signature`, which means "log in again".
