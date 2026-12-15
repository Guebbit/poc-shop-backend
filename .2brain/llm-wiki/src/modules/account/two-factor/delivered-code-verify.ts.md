---
source: src/modules/account/two-factor/delivered-code-verify.ts
source_sha256: 291d855704a45f790ea2630f83852551407405547aa1f31058687a661d33a2f8
context_sha256: e7e0f1547198fc455987eb6a88eb95813dc383430b78ae0585c236cac7b04ae0
generated_at: 2026-12-14T12:01:13.352271+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/two-factor/delivered-code-verify.ts

## Purpose
Verifies a code that was mailed to a user against the code in flight on their account, without a read-modify-write cycle. The comparison itself is pure. Spending a matched code and counting a miss are conditional writes made through the users module. The same path serves both a second factor's code and the step-up code.

## Key elements
- `verifyDeliveredCode(user, slot, state, code): Promise<FactorCheck>` is the only export.
  - `user` is the account document. `slot` is a `DeliveredCodeSlot` saying where the code is stored. `state` is that slot as loaded on `user`. `code` is what the caller typed.
  - It returns `'unread'` right away if `state` or `state.codeHash` is missing.
  - Otherwise it calls `checkDeliveredCode(state, code, now)` and branches on the verdict:
    - `'match'`: calls `accountUserService.spendDeliveredCode(user, slot, hash, DELIVERED_CODE_MAX_ATTEMPTS, now)`. It resolves `'matched'` if the spend succeeded and `'unread'` if it did not.
    - `'miss'`: calls `accountUserService.recordDeliveredMiss(user, slot, hash, DELIVERED_CODE_MAX_ATTEMPTS)` and resolves `'missed'`.
    - Any other verdict resolves `'unread'`.

## Relationships
- `src/modules/account/two-factor/delivered-codes.ts` supplies `checkDeliveredCode` (the pure comparison) and `DELIVERED_CODE_MAX_ATTEMPTS`.
- `src/modules/account/two-factor/registry.ts` supplies the `FactorCheck` result type.
- `src/modules/users/index.ts` and `src/modules/users/model.ts` supply the types `UserDocument`, `DeliveredCodeSlot` and `DeliveredCodeState`.
- `src/modules/users/friends/account.ts` supplies `accountUserService`, which does the conditional writes (`spendDeliveredCode`, `recordDeliveredMiss`).
- The remaining neighbors (`src/modules/account/services/reauth.ts`, `src/modules/account/two-factor/index.ts`, `src/modules/account/two-factor/methods/email.ts`) are not imported here. The module doc says the function serves both a second factor's code and the step-up code, but the file doesn't show which callers do this.

## Notes
- `matched` means this call actually spent the code. If a parallel request holding the same code wins the spend, this call returns `unread`, not `missed`. That is what makes a code work only once.
- `unread` covers every case where there was nothing to compare: no code, an expired code, attempts used up, or a lost spend race.
- Only a wrong guess against a live code returns `missed`, and only that case counts an attempt.
- `now` is captured once and used for both the check and the spend.
