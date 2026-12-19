---
source: src/modules/account/two-factor/lockout.ts
generated_at: 2026-12-19T11:18:38.930226+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/two-factor/lockout.ts

## Purpose
Defines the per-account wrong-code policy for two-factor authentication. The `users` module stores the failure counters. This file holds the policy values: how many misses cause a lock, how long locks last, and when app and emailed codes stop working. The `account` module owns these decisions and passes them to the `users` door on every reservation. Values come from `rules.generated` (`twoFactorRules.lockout`, sourced from `rules.yaml`).

## Key elements
- `MFA_MAX_FAILURES`: wrong codes an account may have reserved against its armed 2FA before it locks. The comment says ten is what a person mistyping can plausibly reach.
- `MFA_LOCK_MS`: length of the first lock in a run. Each further lock doubles it.
- `MFA_LOCK_MAX_MS`: upper bound on any lock's duration.
- `MFA_MAX_TOTAL_FAILURES`: wrong codes in a row, across all windows, after which app and emailed codes stop and only a backup code works. The comment cites NIST SP 800-63B 3.2.2, which allows at most 100.
- `MFA_LOCK_POLICY`: a frozen object with `maxFailures`, `lockMs` and `lockMaxMs`. It is the set of three numbers `users` needs to reserve an attempt and set a lock.
- `lockLengthMs(total)`: returns the length of the lock set by a window's tenth wrong code, given the running total read when that code was reserved. The formula is `min(MFA_LOCK_MS * 2^(max(1, ceil(total / MFA_MAX_FAILURES)) - 1), MFA_LOCK_MAX_MS)`.

## Relationships
- Imports `twoFactorRules` from `../rules.generated`, which is not among the listed graph neighbors.
- The graph neighbors are `src/modules/account/services/two-factor-lockout.ts`, `src/modules/account/services/two-factor-outcomes.ts`, `src/modules/account/tests/unit/two-factor-outcomes.test.ts` and `src/modules/account/two-factor/index.ts`. The file content doesn't show how they use these exports.
- `lockLengthMs` duplicates the lock-length calculation that `users` performs inside `reserveMfaAttempt`. The doc comment says the answer and the mail read this copy so the two cannot disagree.

## Notes
- The `total` passed to `lockLengthMs` is the running total before the miss being locked. It is not the total after that miss.
- `lockLengthMs` and the `users` calculation must stay in sync. This file's copy is the one that user-facing responses and emails read.
- Tuning the policy means editing `rules.yaml`, not this file.
