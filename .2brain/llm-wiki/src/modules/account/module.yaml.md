---
source: src/modules/account/module.yaml
source_sha256: 9b031baf2caaa994e36f50ee45804e719aaf094cca924952902faa316f66314c
context_sha256: 270fa87b0a20afb4e1689824dc3a36082794db543f1c91cc06d3bb43497e0566
generated_at: 2026-12-14T11:32:29.688724+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/module.yaml

## Purpose
Declarative manifest for the `account` module: the part of the system that answers "who is making this request" (signup, login, sessions, two-factor, OAuth and the account lifecycle). It declares the module's metadata, module dependencies, rate-limit budgets and scheduled jobs.

## Key elements
- **Metadata**: `summary`, `subdomain: generic`, `tags: [tier:core]`.
- **`dependsOn`**:
  - `access`, for `rolesOf`/`assignRole`/`assignDefaultRole`.
  - `users`, for the User document, described as the repo's one shared kernel.
- **`rateLimits`**: named budgets. Each has `name`, `namespace`, an `environmentVariable` override, `defaultMax`, `windowMs`, a `bounds` description and `audited: true`.
  - `mailRecipient`: 10 mails per day to one mailbox (`NODE_MAIL_RECIPIENT_RATE_LIMIT_MAX`). It bounds the victim of a mail bomb.
  - Credential guesses, each with a 15-minute window:
    - `credentialsIdentity`: 10 per account.
    - `credentialsDevice`: 10 per address that presented an invalid device cookie.
    - `credentialsAddress`: 30 per address.
    - `credentialsBlock`: 100 per address block.
    - `credentialsSignedIn`: 10 per signed-in account, for `/password` and `/reauth`.
  - `passwordCheck` (20) and `passwordCheckBlock` (60): password-strength meter checks.
  - Signup budgets, spent on success: `signupIdentity` (5), `signupAddress` (15), `signupBlock` (40).
  - Password-reset budgets, spent on success: `resetIdentity` (5), `resetAddress` (15), `resetBlock` (40).
  - MFA budgets:
    - `mfaChallenge`: 5 guesses per live challenge, 10-minute window.
    - `mfaSend`: 3 deliveries per login challenge, 10-minute window.
    - `mfaAccountSend`: 5 deliveries per signed-in account, 1-hour window.
- **`jobs`** (scheduled):
  - `reapInactiveAccounts` (`reap:inactive-accounts`, daily 02:05): minimises inactive accounts. With deletion enabled, it warns, then soft-deletes, then hard-deletes.
  - `reapPreviousEmails` (`reap:previous-emails`, daily 02:07): forgets the previous email once the undo link has lapsed.
  - `reapAccountExports` (`reap:account-exports`, daily 02:09): deletes built data exports past their TTL.
  - `reapScheduledDeletions` (`reap:scheduled-deletions`, hourly at :13, `staleAfter: 172800`): erases accounts whose deletion grace period has run out, then mails the goodbye.

## Relationships
- `src/modules/account/module.ts` is the sibling module file. This page does not show how `module.ts` consumes the manifest.

## Notes
- `windowMs: shared` means the budget uses the shared browsing window (a minute by default) instead of its own number. The credential and MFA budgets set their own windows because a guess budget that refills every minute bounds nothing.
- Signup and reset budgets are spent by success, not failure. Neither has an account to key a failure budget on, and `postResetRequest` always answers 204 to prevent account enumeration.
- Credential lockouts on the per-account budget double on repeat, up to 8x. A browser with the account's familiar-device cookie skips that budget, so an attacker cannot lock the owner out. A request that names no account is not counted there.
- `credentialsSignedIn` has a trade-off. A stolen session that spends the budget refuses the owner's other sessions until the window ends.
- The MFA challenge budgets bucket on the longer challenge tier, `MFA_CHALLENGE_DELIVERED_TTL_MS`. A window must never end before the challenge it bounds.
- The address-block budgets are sized above the per-address ones because many honest callers can share a block (an office, CGNAT, an IPv6 allocation).
