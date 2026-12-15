---
source: src/modules/account/session/jwt.ts
source_sha256: 9e76f3bd242436b30fd1d92fd119e21eb412af01b2a0c537c0b38bcddce13058
context_sha256: 392e8c0e9b62b0b0e2d10ff162d71bc97cb47ed794f0731eec277d6c3590ef68
generated_at: 2026-12-14T11:43:40.378271+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/session/jwt.ts

## Purpose
JWT creation and verification for the account module's JWT session mode, built on `jose`. It issues and verifies this app's access and refresh tokens. Secrets, key rings, audiences, issuer and TTLs come from `./config`, which owns the policy.

## Key elements
- `TokenData`: the claims this app adds to every token.
  - `sub`
  - `auth_time`: when the user last proved themselves. It is copied forward and never re-stamped.
  - `amr`: how the proof was made, using RFC 8176 values.
  - `remember?`: the "remember me" tier.
  - `sid?`: the session family. It appears on access tokens only.
  - `client_id?`: set on access tokens only.
- `AccessTokenData`: `TokenData` with `sid` required.
- `FIRST_PARTY_CLIENT_ID`: the constant `'first-party'`. It is the only client this app issues access tokens to.
- `RotatedSession`: what a rotation returns to the controller: `userId`, `accessToken`, `refreshToken` and `refreshMaxAgeMs`. `refreshMaxAgeMs` is `undefined` for browser-session logins, so the cookie stays a session cookie.
- `TokenRejection`: an `Error` subclass carrying a `reason` of type `ResolveMissReason`. It marks refusals the caller can act on, which the resolver turns into a `{ miss }` answer. Any other error stays a rejection.
- `carriedClaims` (internal): copies `sub`, `auth_time`, `amr` and `remember` to the next token. `remember` is included only when it is set.
- `verifyAgainstRing` (internal): verifies a token with `jwtVerify` under these settings:
  - Algorithm pinned to HS256.
  - `typ` header must match the token kind (`at+jwt` for access, `rt+jwt` for refresh).
  - `iss` and `aud` pinned per kind.
  - Per-kind required registered claims.
  - Payload shape checked by `carriesTokenClaims`.
- `ringKeyLookup` (internal): resolves the key from the `kid` header through `keyForId`. A `kid` that names no current ring member is rejected as `invalid_signature`.
- `rejectionOf` (internal): maps jose errors to `TokenRejection` reasons.
  - Expired token: `expired`.
  - Signature failure: `invalid_signature`.
  - Wrong `typ`, or any other jose error: `malformed`.
  - Non-jose errors are rethrown unchanged.
- `verifyAccessToken(token)`: a stateless access-token check against the access ring. It returns `AccessTokenData`.
- `verifyRefreshWithRow(token)`: verifies a refresh token against the refresh ring, then looks up the session row with `sessionRepository.findByHash(hashToken(token))`. It returns `{ data, row }`. The doc says it rejects with `revoked` unless the row is live and the account may still sign in. The implementation is cut off in the visible content.

The imports show the file also deals with rotation, reuse detection, revocation and activity recording. Those parts are not visible in the content provided.

## Relationships
- `./config`: supplies the key rings, audiences, issuer, expiry and TTLs, and the rotation-grace and reuse-detection windows.
- `./key-ring`: supplies `keyId` and `keyForId`. The latter is used for `kid` lookup.
- `../repository`: `sessionRepository` and the `SessionRow` type. Refresh tokens are found by hash.
- `@infrastructure/security/hash-token`: `hashToken`, used to look up a refresh token's row.
- `@kernel/authentication`: the `ResolveMissReason` type, used by `TokenRejection`.
- `@modules/users/friends/account`: `accountUserService`, the module's declared dependency on `users`.
- `../domain/epoch`: `predatesSessionEpoch`.
- `./activity`: `recordActivity`.
- `./mint-guard`: `assertProofCurrent` and `assertSecondFactor`.
- `../services/revocation`: `revokeFor`.
- `./auth-context`: `resolveProof`.
- `./family-liveness`: `resolveInLiveFamily`.
- `./strategy`: the `SessionSnapshot` type.
- Not visible in the provided content: the roles of `refresh.ts`, `get-refresh-token.ts`, `jwt-strategy.ts` and the authentication doc. Their roles are not described here.

## Notes
- Access and refresh tokens use different `typ` headers and different `aud` values. A refresh token presented as a bearer is therefore refused even if the two rings share a secret.
- `auth_time`, `amr` and `remember` are copied forward on every access mint and rotation. `sid` and `client_id` are never carried forward.
- A rotated-away refresh token still has its row, which reuse detection needs. `verifyRefreshWithRow` refuses it, though the rotation itself still reads it.
- Related docs are at `docs/modules/account-sessions.md#jwt-mode-two-tokens-two-lifetimes-two-homes`.
