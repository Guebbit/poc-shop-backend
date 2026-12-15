---
source: src/modules/account/metrics.ts
source_sha256: 7bfa9b97557d4989292ce977e9e6d8dbd57ff3c19055b381f325a5268c5f2849
context_sha256: c2d73640c782fa625d61ed66df1de1f20d06a4ec8d2c6bec1b654ba5c9a210ed
generated_at: 2026-12-14T11:31:30.044408+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/metrics.ts

## Purpose
Declares the account/auth domain's Prometheus counters (via `prom-client`) and registers them on the shared `metricsRegistry`. A single `/metrics` scrape then carries them alongside the HTTP metrics. Nothing imports them to read them. `GET /observability/metrics/overview` finds them by metric name on the registry.

## Key elements
Every export is a `Counter` registered on `metricsRegistry`. Most use a `status` label (declared `as const`, so `inc({ status })` is type-checked), which gives both a volume and a success-ratio signal.

- **Login and session:**
  - `authLoginTotal` (`auth_login_total`)
  - `authSignupTotal`
  - `authRefreshTotal`
  - `authReauthTotal` (step-up re-auth)
  - `authOauthTotal` (labels `provider` and `status`)
- **Passwords:**
  - `authPasswordResetTotal` (counts only the request for a reset link)
  - `authPasswordResetConfirmTotal` (the token-spending confirmation)
  - `authPasswordChangeTotal` (authenticated change flow)
- **Email:**
  - `authEmailVerifyTotal` (confirmation only; the send is not counted)
  - `authEmailChangeConfirmTotal`
  - `authEmailChangeUndoTotal`
- **Account lifecycle:**
  - `authAccountDeleteTotal` (status values: `scheduled`, `canceled`, `purged`, `failure`)
  - `accountExportFailedTotal` (data exports whose build failed; no labels)
- **Two-factor:**
  - `authTwoFactorEnrollTotal`, `authTwoFactorCodeSentTotal`, `authTwoFactorDisableTotal` (labels `method` and `status`)
  - `authTwoFactorChallengeTotal` (login-time challenge)
  - `authTwoFactorBackupCodesRegenerateTotal`
  - `authTwoFactorSecretUnreadableTotal` (no labels; counts authenticator secrets that could not be decrypted)
- **Token security:**
  - `authOneTimeTokenRejectedTotal` (label `flow`)
  - `authRefreshReuseTotal` (`auth_refresh_token_reuse_detected_total`; no labels)

## Relationships
- Imports `metricsRegistry` from `src/infrastructure/observability/metrics-registry.ts` and registers every counter on it.
- The account controllers in the graph neighbors are the likely increment sites. They cover delete-account, OAuth callback, refresh token, 2FA (confirm, disable, method removal, backup codes, login send and login), email change (confirm and undo), password change, reauth and reset-confirm. The file's own comments confirm several of these mappings, for example `POST /account/2fa/confirm` and `POST /account/login/2fa`. The file does not show the call sites.

## Notes
- `authOneTimeTokenRejectedTotal` is pre-initialized to zero for each flow (`password_reset`, `email_verify`, `email_change`, `email_change_undo`, `account_restore`) with `inc({ flow }, 0)`. This lets an `increase()` alert see the first refusal after a restart. The flows mirror `OneTimeTokenFlow` in `src/modules/account/services/tokens.ts`, so a new flow needs adding to this list. Flow values must be literals, never request data.
- Related flows get separate counters so their series are not mixed. Examples are reset request vs. confirm, verify vs. email-change confirm vs. undo, and OAuth vs. `authLoginTotal`.
- Several counters are documented as security signals. Examples are login failures (credential stuffing), reauth failures (stolen-session probing), 2FA code-sent spikes without matching challenges (send endpoint abused as a mail cannon), and refresh reuse (token leak; each increment also revoked the account's refresh set).
- Naming follows `<domain>_<subject>_total`. `authRefreshReuseTotal` is the one whose metric name (`auth_refresh_token_reuse_detected_total`) differs from the export name.
