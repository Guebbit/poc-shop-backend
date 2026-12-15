---
source: src/modules/account/services/two-factor-enrollment.ts
source_sha256: f3b2efea5b463e2a651e815fec1ce4d8a1c8088f0853ce2750a8d09f57f21747
context_sha256: bf5cffd79ccc212afe45885a9c6b5d5c07934c6f2866b4d084cd70c64f11e693
generated_at: 2026-12-14T11:41:43.286164+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/two-factor-enrollment.ts

## Purpose
Service layer for managing an account's second factors: reporting status, starting (or restarting) enrollment of a method, arming it, removing one or all, and minting backup codes. It decides which method entry to load and when the account-level flag flips. Each method's own rules live in `../two-factor/registry`.

## Key elements
- `entryFor(user, method)` – returns the user's entry for a method, creating an empty one if missing. It reads the pushed entry back so the handler gets the Mongoose subdocument, not the plain literal.
- `isArmedAuthenticator(entry)` – true for a `totp` entry with `enrolledAt` set. This is the factor a staff role is gated on.
- `PENDING_AUTHENTICATOR_TTL_MS` – 10 minutes (`10 * MINUTE_MS`). It is how long a replacement authenticator secret may wait for its confirm.
- `writeRemoval(user, options, hadAuthenticator)` – writes a factor removal through `announceInTransaction`.
  - If the last armed authenticator app of an account holding a staff role (tenant or platform, checked via the `@modules/access` service) was removed, it emits `ACCOUNT_AUTHENTICATOR_REMOVED` in the same transaction. `api-keys` uses that event to revoke keys minted under the app.
  - The roles are read before the update. The loaded user copy is adopted only after commit, via `adoptTwoFactorOutcome`.
- `twoFactorStatus(userId)` – `GET /account/2fa`. It returns:
  - `enabled`, plus armed methods with `enrolledAt`;
  - `available` methods with their eligibility;
  - `backupCodesRemaining`;
  - `factorsOff: true` once `mfaTotalFailures >= MFA_MAX_TOTAL_FAILURES`.
  
  Entries still being enrolled are not listed.
- `setupTwoFactorMethod(userId, method, code, context)` – `POST /account/2fa/methods/{method}/setup`.
  - It rejects with 404 for an unknown method, and with 422 if the method is not enrollable.
  - It also rejects with 422 if a delivered method is already armed.
  - If nothing is armed yet, it proceeds without a code.
  - Otherwise it requires a code or backup code (422 if missing), verified through `verifyArmedFactor` and `settleVerdict`.
  - The result is wrapped with `audited(... AUTH_2FA_SETUP ...)`, recording whether a backup code was used.
- `beginReplace(user, handler, context)` – for an already-armed authenticator app. The handler mints a new secret into a scratch entry. That secret is parked as `pendingAuthenticator` next to the untouched armed entry. A lost race returns 422 `not-enabled`.
- `beginSetup(user, handler, context)` – delegates to `beginReplace` if the method is armed. Otherwise it applies the send-cooldown check for delivered methods (`tooSoon`) and goes on to the handler's setup. The visible part of the file ends partway through this function.

## Relationships
- `@infrastructure/i18n` (`t`) – supplies the localized rejection messages.
- `@infrastructure/http/response` – `generateSuccess` and `generateReject` build the responses.
- `@infrastructure/http/errors` – `rejectDatabaseEnvelope('auth', error)` converts thrown errors to reject responses.
- `@infrastructure/persistence/versioning` – `isLostRace` detects a concurrent change in `beginReplace`.
- `@kernel/outbox` – `announceInTransaction` writes the event atomically with the removal.
- `@kernel/access/tenant` – `DEPLOYMENT_TENANT_ID` is used for the role lookup.
- `@modules/access` – its access service is queried for the account's tenant and platform roles, to tell whether the account holds a staff role.
- `@domain-primitives/time` – `MINUTE_MS` is used for the pending-authenticator TTL.
- `../audit` and `../events` – `accountAuditActions` and `ACCOUNT_AUTHENTICATOR_REMOVED`.
- `./caller` – `withOwnAccount` loads the caller's own account for every operation.
- `@modules/users` (`accountUserService`) – performs the persistence writes.
- `../two-factor` – holds the method handlers and helpers.
- `./two-factor-outcomes` and `./two-factor-lockout` – shared helpers for results, auditing and code verification.
- `./revocation` (`revokeFor`) – imported, but its use is not visible in the shown portion.
- `src/infrastructure/adapters/logger.ts`, `src/infrastructure/i18n/context.ts`, `src/modules/access/services/index.ts` and `src/modules/account/services/index.ts` are graph neighbors. No direct use of them is visible in the shown portion.

## Notes
- Restarting an armed authenticator never disarms it. An abandoned replace leaves the working app in place.
- Armed delivered methods (such as email) cannot be replaced at all, because the code goes to the same address either way.
- The "already armed" refusal happens before any code check, so it costs no wrong-code attempt.
- Setup demands fresh critical auth at the route level. The service then asks for a factor or backup code once any factor is armed.
