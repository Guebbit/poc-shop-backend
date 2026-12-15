---
source: src/modules/account/two-factor/lockout.ts
generated_at: 2026-12-14T12:01:33.818404+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/two-factor/lockout.ts

## Purpose
Defines the per-account wrong-code policy for two-factor authentication. The `users` module stores the failure counters. This file holds the policy: how many misses cause a lock, how long locks last, and when app and emailed codes stop working. The policy is passed to the users door on every reservation.

## Key elements
- `MFA_MAX_FAILURES`: wrong codes an account may have reserved against its armed 2FA before it locks. Read from `rules.yaml` via `twoFactorRules.lockout.maxFailures`. The doc comment says ten is what a person mistyping can plausibly reach.
- `MFA_LOCK_MS`: length of the first lock in a run. Each further lock doubles it. Read from `rules.yaml`.
- `MFA_LOCK_MAX_MS`: upper bound on any lock's duration. Read from `rules.yaml`.
- `MFA_MAX_TOTAL_FAILURES`: wrong codes in a row, across all windows, after which app and emailed codes stop and only a backup code works. The doc comment cites NIST SP 800-63B 3.2.2, which allows at most 100. Read from `rules.yaml`.
- `MFA_LOCK_POLICY`: a frozen (`as const`) object with `maxFailures`, `lockMs` and `lockMaxMs`. These are the three numbers `users` needs to reserve an attempt and set a lock.
- `lockLengthMs(total)`: returns the duration of the lock set by a window's tenth wrong code. It takes the running total read when that code was reserved, before the miss being locked. It computes `MFA_LOCK_MS * 2^(max(1, ceil(total / MFA_MAX_FAILURES)) - 1)`, capped at `MFA_LOCK_MAX_MS`.

## Relationships
- Imports `twoFactorRules` from `../rules.generated`, the source of every threshold. This is an import only, not a graph neighbor.
- `lockLengthMs` mirrors the computation `users` does inside `reserveMfaAttempt`. The doc comment says this copy is what the answer and the mail read, so the two cannot disagree.
- Graph neighbors: `src/modules/account/services/two-factor-lockout.ts`, `src/modules/account/services/two-factor-outcomes.ts`, the unit test `src/modules/account/tests/unit/two-factor-outcomes.test.ts`, and `src/modules/account/two-factor/index.ts`. The file content doesn't show how each of them uses this module.

## Notes
- The constants are not defined here. Changing them means editing `rules.yaml` and regenerating `rules.generated`.
- `lockLengthMs` must stay consistent with the lock-length calculation inside `users`' `reserveMfaAttempt`. The doc comment says this function exists so the answer and the mail agree with it.
- `Math.max(1, ...)` makes totals of 0 or below behave like the first lock, with no doubling.
