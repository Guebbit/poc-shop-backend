---
source: src/modules/account/rules.yaml
source_sha256: e9c214ca335d89a968ada61891f3b35fee1c9374527161dcce5662a41396824f
context_sha256: 4c133e8e18d45dbdab792e2f46851e01faeec4c35cdffea393ec2e9bd013de63
generated_at: 2026-12-14T11:35:13.027836+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/rules.yaml

## Purpose
Plain-data definition of Account's two-factor authentication numbers: lockout policy and delivered-code (email/SMS) settings. The header says a PHP twin copies these values. The file isn't read at boot. `npm run regenerate` writes a generated TypeScript rules file from it. Values carry units in their key names, and the file has no expressions, so durations are written out in full.

## Key elements
All keys sit under `twoFactor`.

**`lockout`** (per-account wrong-code policy):
- `maxFailures: 10`: wrong codes an account may have reserved against its armed 2FA before it locks.
- `lockMs: 900000`: first lock of a run lasts 15 minutes. Each further lock in the run doubles it.
- `lockMaxMs: 7200000`: the longest a lock may last, 2 hours.
- `maxTotalFailures: 100`: wrong codes in a row, across all windows, after which app and emailed codes stop and only a backup code works. A right code resets the count. A password reset does not.

**`deliveredCodes`** (short numeric codes sent by email or SMS):
- `digits: 6`
- `ttlMs: 600000`: a code is accepted for 10 minutes.
- `resendSeconds: 30`: minimum gap between two deliveries of the same method, which the client counts down.
- `maxAttempts: 5`: wrong guesses before a code is burned. The comments name this, not the hash, as the protection for six digits.

## Relationships
- `src/modules/account/cases/code-normalization.cases.yaml`, `src/modules/account/rules.breached-passwords.txt` and `src/modules/api-keys/module.ts` are graph neighbors, but the file's content doesn't reference them, so no direct interaction is visible here.

## Notes
- Edit this file, not the generated output, then regenerate. Keep the PHP twin in sync, since it copies these numbers.
- The 10-failure window and the 100-failure total relate to NIST SP 800-63B 3.2.2, which the comments cite as allowing at most 100 consecutive wrong codes.
- Units are in the key names (`Ms` for milliseconds, `Seconds` for seconds). `resendSeconds` is the only value in seconds.
