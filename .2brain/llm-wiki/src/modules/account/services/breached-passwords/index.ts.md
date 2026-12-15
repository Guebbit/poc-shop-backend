---
source: src/modules/account/services/breached-passwords/index.ts
source_sha256: 56d867cf3bd954ed6bdf0d11ecbc98ee8ee3b7cdc5b44f38753f1c890240dbe4
context_sha256: 830638f1d2990c1dabefc506ae20aabd2b7a1f46c3e014ab5ad48c67b358ade3
generated_at: 2026-12-14T11:36:04.221234+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/breached-passwords/index.ts

## Purpose
Refuses breached passwords at the point they are being set. It has two independent checks: a bundled list of common breached passwords, and the HIBP (Have I Been Pwned) k-anonymity range API. It is never used on login, because refusing a login would confirm a guess to an attacker and lock out the user it is meant to help. Both checks fail open: any failure accepts the password.

## Key elements
- `isInBundledBreachList(password)`: synchronous, network-free exact match, case-sensitive, against a `Set` loaded once at import time from `rules.breached-passwords.txt`.
- `checkHibpRange(password)`: SHA-1 hashes the password and sends only the 5-hex-character prefix to `https://api.pwnedpasswords.com/range/<prefix>`. It matches the suffix locally and returns `{ breached, count? }`.
  - It sends `Add-Padding: true` and ignores padded entries with count 0.
  - It sets `redirect: 'error'` and a timeout from `NODE_PASSWORD_BREACH_HIBP_TIMEOUT_MS`.
  - It caps the body size with `readCappedText` at `DEFAULT_BODY_CAP_BYTES`.
  - Any error (network, timeout, non-OK status, malformed body) is logged with `logger.warn` and returns `{ breached: false }`.
- `checkPasswordBreach(password)`: combines both checks. It checks the bundled list first, if `NODE_PASSWORD_BREACH_LIST` is on, and returns early on a hit. Otherwise it calls HIBP only if `NODE_PASSWORD_BREACH_HIBP` is on. It is the only function that exposes `count`.
- `assertPasswordNotBreached(password)`: the check that password-set paths call. It returns `ResponseErrorItem[]`: empty if the password is acceptable, or a single `password` field error with the `validation.password-breached` message. It never says which breach matched.

## Relationships
- Imports `breachedPasswordsConfig` from `src/modules/account/config.ts` for the feature flags and the HIBP timeout.
- Uses `logger` (`src/infrastructure/adapters/logger.ts`) to log fail-open failures.
- Uses `readCappedText` and `DEFAULT_BODY_CAP_BYTES` (`src/infrastructure/http/read-capped-body.ts`) to read the HIBP response safely.
- Uses `fieldError` and `ResponseErrorItem` (`src/infrastructure/http/response.ts`) to build its error output.
- Uses `t` (`src/infrastructure/i18n/index.ts`) for the localized error message. `src/infrastructure/i18n/context.ts` is a graph neighbor, but this file doesn't use it directly.
- The neighboring `src/modules/account/services/password-reset.ts`, `src/modules/account/services/password.ts`, `src/modules/account/services/signup.ts` and `src/modules/account/controllers/post-password-check.ts` sit in the password-set and check flow. The code here doesn't name its callers, but the doc comments say the advisory endpoint is the one caller that reads `count`.
- `src/modules/account/tests/unit/breached-passwords.test.ts` covers the module.

## Notes
- The bundled list is built by `src/modules/account/scripts/refresh-breached-passwords.ts`. The PHP twin of this service keeps its own copy of the list.
- It is read synchronously with `readFileSync` at import time, so a missing file fails at module load.
- The bundled-list match is case-sensitive, so `password1!` and `Password1!` are different candidates.
- Rung 3, a strength meter, exists only in the paired frontend as advice. Nothing here enforces it.
- The `// Stryker disable/restore` comments around the warn log exclude it from mutation testing.
