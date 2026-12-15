---
source: tests/support/setup-environment.ts
source_sha256: e2e250433d17d3e5f6aa079dadb1b35dab61378b99460c754e281299a7f9e202
context_sha256: da653c52a14f4bda877793230a4a9bcc2bbfcc7eb410d4b1108dd7a750642176
generated_at: 2026-12-14T16:05:34.096298+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/setup-environment.ts

## Purpose
Jest `setupFiles` module that seeds the test worker's default environment variables. `setup.ts` imports it first because the config store reads `process.env` once, at its first read. Writes that happened after i18n or validation-message imports could therefore be missed. Every assignment uses `??=`, so a real environment variable always wins.

## Key elements
This file has no exports. It is a series of `process.env.X ??= '...'` side effects, grouped as follows:

- **Rate-limit budgets (raised, not disabled):**
  - Global per-IP: `NODE_RATE_LIMIT_MAX` (100000), a literal that mirrors the live default.
  - Credential limiters: `NODE_AUTH_RATE_LIMIT_*` (10000).
  - Account- or address-keyed limiters, mostly 1000:
    - submission
    - signup
    - reset
    - upload
    - payment webhook, confirm, decline and intent
    - invoicing
    - orders export and note
    - mail recipient
    - checkout
    - returns
    - note
    - cart merge
    - MFA send
    - API key
    - password check
- **Window:** `NODE_RATE_LIMIT_WINDOW_MS` is set to 600000, ten times the default.
- **Required config:**
  - `NODE_SUPPORT_EMAIL`.
  - Bank transfer beneficiary and IBAN, so the `shop` scenario's `order.awaitingTransfer` guarantee can be built.
  - Legal and operator identity: country, shop timezone, name, street, city, zip, phone.
  - Two VAT rates (0.22 and 0.10).
- **Query time limit:** `NODE_MONGO_MAX_TIME_MS` is set to 60000 so a busy host doesn't trip it.
- The visible content ends partway through a comment about the HIBP (breached-password) outbound check. I can't describe what it sets.

## Relationships
- `tests/support/setup.ts` imports this file first, before i18n and validation messages that may read config as they load.

## Notes
- **Budgets vs. rules:** Only budgets are raised. Business rules (a cap, a per-line ceiling) are never raised here, because the scenario suites build the demo shop in this environment and a loosened rule would pass seeds that production refuses. A test that needs a looser rule should use `withEnvironmentOverrides`.
- **Literals only:** Values are literals, not imported from `rate-limit.ts`. Importing it would build the limiter before the variable is set.
- **Raise all variants:** The four credential budgets are raised together. Raising only one just moves which limiter the suite trips.
- **Fuzz sizing:** The fuzz suite sets the rate-limit floor. A stray 429 shows up as a contract failure, since no endpoint declares it. If a new module tips the limit, raise it again.
- **Success-spending limiters:** Submission, signup, reset and upload limiters spend budget on successful requests, so green runs can trip them too.
- **MFA challenge cap:** `NODE_MFA_CHALLENGE_MAX` is deliberately left at its production default (5). `two-factor.test.ts` relies on it to prove the challenge is killed after too many wrong attempts.
- **Dedicated tests:** Limiter tests can still reach their limits by setting lower values. `query-time-limit.test.ts` sets its own small query limit.
- **No `.env`:** A test run loads no `.env`, which is why required config is set here.
