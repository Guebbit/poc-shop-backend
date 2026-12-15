---
source: src/modules/account/session/config.ts
source_sha256: 31afa15919782d5849051f613d0c2efe2aa01f78f6ff23d0b38251e2afe56650
context_sha256: f76520ab1e4d4166097ae35c010b2714e7c47ca29473b4c8f38d81bca4dc737e
generated_at: 2026-12-14T11:43:22.992109+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/session/config.ts

## Purpose
Declares the account-session policy as a typed config (`sessionConfig`) and exposes small getters over it. It covers which session mode runs (`jwt` or `cookie`), how long each session tier lives, the signing and encryption key rings, token issuer and audiences, and the refresh-rotation windows. It is named `config.ts` because it reads policy and issues no tokens.

## Key elements
- `sessionConfig`: the `defineConfig` schema, named `account-sessions`. Its fields:
  - **Mode and tiers:** `NODE_SESSION_MODE` (default `jwt`), and `NODE_SESSION_TIME_SHORT`, `NODE_SESSION_TIME_MEDIUM` and `NODE_SESSION_TIME_LONG` (defaults 1 day, 7 days and 30 days, in seconds).
  - **Staff limits:** `NODE_SESSION_IDLE_TIME_STAFF` (default 1800) and `NODE_SESSION_LIFETIME_STAFF` (default 86400). `0` switches either one off.
  - **Access token:** `NODE_TOKEN_ACCESS_TIME` (default 600).
  - **Key rings and secrets:** `NODE_TOKEN_ACCESS` and `NODE_TOKEN_REFRESH` (key rings), `NODE_TOTP_ENCRYPTION_KEY` (versioned key ring), and `NODE_DEVICE_COOKIE_SECRET` (a secret that is production-only).
  - **Claims:** the optional `NODE_TOKEN_ISSUER`, `NODE_TOKEN_ACCESS_AUDIENCE` and `NODE_TOKEN_REFRESH_AUDIENCE`.
  - **Rotation windows:** `NODE_TOKEN_ROTATION_GRACE_MS` (default 10 s) and `NODE_TOKEN_REUSE_WINDOW_MS` (default `DAY_MS`).
- `check` (inside `sessionConfig`): a boot-time cross-field rule. In `jwt` mode, `NODE_TOKEN_REUSE_WINDOW_MS` must exceed `NODE_TOKEN_ROTATION_GRACE_MS`. It is skipped in `cookie` mode.
- `selectsCookieMode` (internal): reads the raw `NODE_SESSION_MODE` (trimmed, lower-cased). The two JWT key-ring fields use it as `skipWhen`, so `cookie` deployments do not need those rings.
- `TOKEN_EXPIRY` (internal): maps each `RememberTier` to its env var. `satisfies Record<RememberTier, string>` makes a missing tier a compile error.
- `getSessionMode()`: the current mode.
- `getExpiryTime(remember?)` and `getExpiryTimeMilliseconds(remember?)`: server-side session lifetime. This is the refresh-token life in `jwt` mode and the session row's life in `cookie` mode. With no tier it falls back to `short`.
- `getCookieMaxAgeMilliseconds(remember?)`: milliseconds when a tier is ticked, otherwise `undefined` (a browser-session cookie with no `Max-Age`).
- `getStaffIdleTimeSeconds()` and `getStaffLifetimeSeconds()`: the staff and admin idle timeout and absolute lifetime cap.
- `getAccessExpiryTime()`: access-token lifetime, kept separate from the refresh fallback.
- `getAccessTokenRing()` and `getRefreshTokenRing()`: key rings, newest first.
- `getTokenIssuer()`, `getAccessTokenAudience()` and `getRefreshTokenAudience()`: each returns the configured value or derives one from `NODE_URL` (via `siteConfig`) with trailing slashes stripped. The refresh audience defaults to `NODE_URL` + `/account/refresh`.
- `getTotpEncryptionKeyRing()`: returns `VersionedKey[]`, used to protect second-factor material.
- `getRotationGraceMilliseconds()`: the grace window for a just-rotated refresh token.
- The file continues with at least one more getter for the reuse window. That part is not shown here.

## Relationships
- **Config framework:** it builds on `src/infrastructure/config/define.ts` (`defineConfig`) and `src/infrastructure/config/fields.ts` (`choice`, `int`, `keyRing`, `secret`, `text`, `versionedKeyRing`). It uses the `Environment` type from `src/infrastructure/config/store.ts`.
- **`src/infrastructure/http/config.ts`:** `siteConfig().NODE_URL` supplies the default issuer and audiences.
- **`src/domain-primitives/time.ts`:** supplies `DAY_MS` for the reuse-window default.
- **`src/infrastructure/security/versioned-secret.ts`:** supplies the `VersionedKey` type.
- **`src/modules/account/session-mode.ts`:** supplies `SESSION_MODES` and the `SessionMode` type.
- **Consumers:** the getters are meant for the session strategies and helpers (`src/modules/account/session/cookie-strategy.ts`, `src/modules/account/session/jwt-strategy.ts`, `src/modules/account/session/device-cookie.ts`, `src/modules/account/session/idle.ts`). The header comment names `./jwt`, `./cookie-strategy` and `./cookies` as users of this policy. `src/modules/account/module.ts`, `src/modules/account/services/public-config.ts`, `src/modules/account/services/reencrypt.ts` and `src/modules/account/controllers/get-refresh-token.ts` are also graph neighbors. The visible code does not show how they use it.

## Notes
- Key-ring presence rules (`minLength: 16`, `minBytes: 32`, a placeholder rejection) apply to every comma-separated member. A rotated-in second entry left as the placeholder therefore still blocks boot.
- The TTL defaults keep an unset variable from meaning a TTL of zero. Zero would expire every token as soon as it was signed.
- `NODE_DEVICE_COOKIE_SECRET` is `productionOnly`. When it is unset on a developer machine, the device cookie is never set or honoured. In production, an unset value or the placeholder refuses to boot.
- Getters call `sessionConfig()` on every call, so changes to the environment are honoured.
- The refresh audience differs from the access audience on purpose, so a token of one kind is refused as the other.
