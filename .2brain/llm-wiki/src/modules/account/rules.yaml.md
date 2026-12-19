---
source: src/modules/account/rules.yaml
generated_at: 2026-12-19T11:15:04.926082+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/rules.yaml

## Purpose
Plain-data definition of the account module's two-factor numbers (lockout policy and delivered-code settings). It is a data-only file: no expressions are allowed, so durations are written out in full milliseconds. The header describes it as data "the PHP twin copies", so a PHP counterpart is meant to mirror these values.

## Key elements
- `twoFactor.lockout`: per-account wrong-code policy.
  - `maxFailures: 10`: wrong codes reserved against an armed 2FA before the account locks.
  - `lockMs: 900000`: first lock of a run lasts 15 minutes. Each further lock in the run doubles it.
  - `lockMaxMs: 7200000`: cap on lock duration (2 hours).
  - `maxTotalFailures: 100`: consecutive wrong codes, across all windows, after which app and emailed codes stop working and only a backup code works. A right code resets the count. A password reset does not. The comment ties the 100 to NIST SP 800-63B 3.2.2.
- `twoFactor.deliveredCodes`: short numeric codes sent by delivered methods (email, SMS).
  - `digits: 6`
  - `ttlMs: 600000`: a code is accepted for 10 minutes.
  - `resendSeconds: 30`: minimum gap between two deliveries of the same method. This is the client countdown.
  - `maxAttempts: 5`: wrong guesses before a code is burned. The comment says this limit, not the hash, is what protects six digits.

## Relationships
- `src/modules/account/cases/code-normalization.cases.yaml` and `src/modules/account/rules.breached-passwords.txt` are graph neighbors. The file content shows no direct reference to either.

## Notes
- The file is not read at boot. According to its header, `npm run regenerate` writes `rules.generated.ts` from it.
- Units are in the key names (`Ms`, `Seconds`). `resendSeconds` is in seconds, while the other durations are in milliseconds.
- Edit this file, then regenerate. Don't edit the generated TypeScript directly.
- Changes should be kept in sync with the PHP twin.
