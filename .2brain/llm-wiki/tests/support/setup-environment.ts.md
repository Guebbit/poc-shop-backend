---
source: tests/support/setup-environment.ts
source_sha256: 98f38cd3d489c1349d562742ddccf7cb023d86866927f6731d3b086a35bccdfb
context_sha256: da653c52a14f4bda877793230a4a9bcc2bbfcc7eb410d4b1108dd7a750642176
generated_at: 2026-12-19T12:40:52.678819+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/setup-environment.ts

## Purpose
Sets the Jest worker's default environment variables. It is registered as jest's `setupFiles` and is imported first by `setup.ts`. It is a separate file because the config store reads `process.env` once, at the first read. `setup.ts` imports i18n and the validation messages, and those may read config as they load. Imports evaluate in order, so writes made here land before any such read.

## Key elements
The file has no exports. It is a series of `process.env.X ??= '...'` statements, so a real environment variable always wins.

- **Rate-limit budgets**
  - Raised, not disabled, so a runaway loop still terminates.
  - `NODE_RATE_LIMIT_MAX` is `'100000'`. It is a literal because importing the constant from `rate-limit.ts` would build the limiter before this line runs.
  - `NODE_RATE_LIMIT_WINDOW_MS` is `'600000'`, ten times the default one minute.
  - The credential limiters (`NODE_AUTH_RATE_LIMIT_*`) are `'10000'`. All of them are raised together, so the suite does not just trip a different one.
  - The submission, signup, reset, upload, webhook, payment-confirm, invoicing, order-export, order-note, mail-recipient, checkout, returns, note, cart-merge, MFA-send, API-key and password-check limiters are all `'1000'`. Several of these spend their budget on successful requests, and many are keyed on the account rather than the address.
- **Support email:** `NODE_SUPPORT_EMAIL`, because mail config refuses to load without it.
- **Bank transfer:** `NODE_BANK_TRANSFER_BENEFICIARY` and `NODE_BANK_TRANSFER_IBAN`. The `shop` scenario declares an `order.awaitingTransfer` guarantee, which needs this payment method to be offered.
- **Legal and tax:** `NODE_LEGAL_COUNTRY`, `NODE_SHOP_TIMEZONE`, `NODE_LEGAL_NAME`, `NODE_LEGAL_STREET`, `NODE_LEGAL_CITY`, `NODE_LEGAL_ZIP` and `NODE_LEGAL_PHONE`. Real values are needed so tax assertions don't pass by coincidence with the code's `0.22`/`0.1` fallback.
- **Mongo:** `NODE_MONGO_MAX_TIME_MS` is `'60000'`. The per-query limit stays wired in, but at a ceiling a busy host can't trip.
- **Breached-password check:** a comment block about rung 2 (`checkHibpRange`) opens near the end of the visible content. The block is cut off there.

## Relationships
- `tests/support/setup.ts` imports this file first, before i18n and the validation messages. That ordering is the reason the file exists.

## Notes
- Only budgets are raised. Business rules (a cap, a per-line ceiling) never are, because the scenario suites seed the demo shop in this environment, and a raised rule would let through a seed that production refuses. A test that needs a looser rule sets it itself with `withEnvironmentOverrides`.
- A 429 caused by an exhausted limiter shows up as a contract or fuzz failure, because no endpoint declares that status. If a new module trips a limit, raise it here.
- `NODE_MFA_CHALLENGE_MAX` is deliberately not raised. `two-factor.test.ts` relies on its production default of 5 to check that a challenge is killed after too many wrong attempts.
- The limiter tests can still reach their limiters by setting lower values themselves.
- The fuzz suite sets the floor for `NODE_RATE_LIMIT_MAX`. It fires `TEST_FUZZ_RUNS` requests at every non-multipart operation as admin, customer and anonymous, all from one address.
- The shared address bucket sees about 29 failures per run, so `10000` covers `TEST_FUZZ_RUNS` up to roughly 300.
- `NODE_MFA_SEND_MAX` and `NODE_MFA_ACCOUNT_SEND_MAX` are raised because that limiter uses its own fixed ten-minute window and ignores `NODE_RATE_LIMIT_WINDOW_MS`.
- A test run loads no `.env`, which is why values such as the bank-transfer ones are set here.
- Tests must not depend on live third-party calls. The HIBP breached-password lookup is a real outbound call, so it is switched off by default in this environment.
