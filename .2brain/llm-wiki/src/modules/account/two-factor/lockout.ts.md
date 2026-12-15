---
source: src/modules/account/two-factor/lockout.ts
generated_at: 2026-12-15T06:11:09.532490+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/two-factor/lockout.ts

## Purpose
Defines the per-account wrong-code policy for two-factor authentication. The `users` module stores the failure counters. This file holds the policy: how many misses cause a lock, how long locks last, and when app and emailed codes stop working. The policy is handed to the users door on every reservation. All values come from the generated `twoFactorRules` (`rules.yaml`).

## Key elements
- `MFA_MAX_FAILURES`: wrong codes an account may have reserved against its armed 2FA before it locks. The source comment says ten is what a person mistyping can plausibly reach.
- `MFA_LOCK_MS`: how long the first lock of a run lasts. Each further lock doubles it.
- `MFA_LOCK_MAX_MS`: the longest a lock may last.
- `MFA_MAX_TOTAL_FAILURES`: the number of wrong codes in a row, across all windows, after which app and emailed codes stop and only a backup code works. The comment notes that NIST SP 800-63B 3.2.2 allows at most 100.
- `MFA_LOCK_POLICY`: a read-only object holding `maxFailures`, `lockMs` and `lockMaxMs`. These are the three numbers `users` needs to reserve an attempt and set a lock.
- `lockLengthMs(total)`: returns the length of the lock set by a window's tenth wrong code. `total` is the running total read when that code was reserved, before the miss being locked. The result is `MFA_LOCK_MS * 2^(n-1)`, capped at `MFA_LOCK_MAX_MS`, where `n = max(1, ceil(total / MFA_MAX_FAILURES))`.

## Relationships
- Every constant is read from the generated `twoFactorRules` import (`rules.yaml`).
- The `lockLengthMs` doc comment says `users` computes the same figure inside the reservation (`reserveMfaAttempt`). This copy is the one the answer and the mail read, so the two cannot disagree.
- The neighbors `src/modules/account/services/two-factor-lockout.ts` and `src/modules/account/services/two-factor-outcomes.ts` (with its unit test `src/modules/account/tests/unit/two-factor-outcomes.test.ts`) and `src/modules/account/two-factor/index.ts` sit next to this file in the dependency graph. The file's content does not show how they use it.

## Notes
- `lockLengthMs` duplicates the lock-duration calculation that `users` does in `reserveMfaAttempt`. If either formula changes, the other has to change with it.
- The lock-duration formula uses `MFA_MAX_FAILURES` as the window size, so changing that constant also changes the doubling steps.
