---
source: src/modules/account/services/two-factor-lockout.ts
source_sha256: cd9a0a3709bbb1587c2a5d9eb74a6a6542c5ec1e4b6adbf00f50caeea5e2e3b1
context_sha256: f5b650baff81175f88beb9b01b9982f4a70c8c4f60c43de93674aa8bf7d4d6b5
generated_at: 2026-12-14T11:42:01.863801+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/two-factor-lockout.ts

## Purpose
Checks a typed code against an account's armed two-factor methods, behind a per-account wrong-code cap. Every flow that asks for a code goes through this file. It also turns the outcome into a success or rejection response.

## Key elements
- **`verifyArmedFactor(user, code, context)`** reserves an attempt first with one atomic write (`reserveMfaAttempt` with `MFA_LOCK_POLICY`). If no reservation is granted, it returns `'locked'` and compares nothing. Otherwise it cleans the code and walks the factors. A match calls `resetMfaAttempts`. A miss goes to `settleMiss`.
- **`FactorVerdict`** is the verdict type: `'matched' | 'matched-by-backup-code' | 'wrong' | 'locked' | 'off'`.
- **`settleVerdict(verdict, user, onMatch)`** maps a verdict to a response:
  - A match runs `onMatch(byBackupCode)`.
  - `locked` saves the spent state with `saveSpent`, then calls `rejectLocked`.
  - `off` calls `rejectFactorsOff`.
  - Anything else calls `rejectWrongCode`.
- **`proveSecondFactor(user, code, context)`** is the `otp` half of `POST /account/reauth`. It returns 422 if `twoFactorEnabledAt` is unset. A right code persists the method state with `persistTwoFactorMethods` and returns `{ byBackupCode }`.
- **`withVerifiedCode(userId, code, context, precondition, onMatch, proof?)`** is the shared shape for remove-method, disable-feature and regenerate-backup-codes. It loads the caller with `withOwnAccount` and runs the `precondition`, which can short-circuit with a rejection. It then verifies the code and runs `onMatch`. It records `byBackupCode` on the optional `proof` note and maps database errors through `rejectDatabaseEnvelope('auth', …)`.
- Internal helpers:
  - `consumeBackupCode` hashes the code with the account's salt and compares it to every stored digest using `constantTimeEqual`, with no early exit. A match is spent with `spendBackupCode`.
  - `verifyInOrder` walks the armed factors sequentially and recursively.
  - `verifyAnyFactor` tries the factors, then backup codes.
  - `settleMiss` counts the miss and decides between `'off'`, `'wrong'` and `'locked'`.

## Relationships
- **`two-factor-outcomes.ts`** supplies `armedEntries`, `notifyLocked`, `rejectFactorsOff`, `rejectLocked`, `rejectWrongCode`, `saveSpent` and the `ProofNote` type.
- **`../two-factor`** (`index.ts`) supplies `MFA_LOCK_POLICY`, `MFA_MAX_TOTAL_FAILURES`, `cleanTypedCode`, `hashBackupCode` and the `TwoFactorMethodHandler` type. Each handler's `verify` does the per-factor check.
- **`caller.ts`** supplies `withOwnAccount`.
- **`src/infrastructure/security/constant-time.ts`** supplies `constantTimeEqual`.
- **`src/infrastructure/http/response.ts`** and **`errors.ts`** supply `generateSuccess`, `generateReject` and `rejectDatabaseEnvelope`.
- **`infrastructure/i18n`** supplies `t`, used for the "not enabled" message.
- **`accountUserService`** (from `@modules/users/friends/account`) does all the persistence: reserve, reset and count attempts, spend backup codes, and persist methods.

## Notes
- **Backup-code order:** Backup codes are tried only after every armed factor has declined. This stops a stolen backup list from shadowing a working authenticator.
- **Sequential walk:** The factor walk is strictly sequential. Each handler mutates its own entry, and a losing branch must not spend anything. An unreadable factor does not stop the walk.
- **Running total:** `mfaTotalFailures` is checked against `MFA_MAX_TOTAL_FAILURES`. When it is reached, the app and emailed codes are stopped (`stopped`) and only backup codes are tried.
- **What counts as a miss:** A miss is added to the running total only when a readable app or a live emailed code was actually compared.
- **Lock notice:** The lock notice is sent only after such a real compare.
- **Enrolment:** Enrolment `/confirm` deliberately does not use this path, because its factor is not armed yet.
