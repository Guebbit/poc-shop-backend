---
source: src/modules/account/tests/unit/two-factor-outcomes.test.ts
source_sha256: e4d392f8cbdc0faca5d36b7e1349374984ca632fee2ecca0d520fb35db39e7c4
context_sha256: 278d6b5cc1269d9d0291377981800524f1fc45e6f2e8ee13d305a51500c566ba
generated_at: 2026-12-14T12:00:20.959603+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/two-factor-outcomes.test.ts

## Purpose
Unit tests for the 2FA lockout outcomes. They cover `rejectLocked` (the 429 returned while a 2FA lock is active), `lockLengthMs` (the escalating lock duration) and `rejectFactorsOff` (the 422 returned when no factor is available). They use no database. The user is a stub, and the clock is passed in as a fixed `NOW` (`2030-01-01T12:00:00.000Z`), so all waits are exact arithmetic.

## Key elements
- `NOW`: the fixed clock value passed to `rejectLocked`.
- `userLockedUntil(lockedUntil, mfaTotalFailures = 0)`: builds a `UserDocument` stub via `asStub` holding only `mfaLockedUntil` and `mfaTotalFailures`.
- `waitOf(user)`: returns `rejectLocked(user, NOW).errors[0].details?.retryAfter`.
- `describe('rejectLocked')` checks that:
  - The response is a 429 with code `RATE_LIMITED`.
  - `retryAfter` is the time left on a running lock, rounded up to whole seconds (e.g. 119,001 ms gives 120).
  - `retryAfter` is never less than 1 second.
  - With no live lock (undefined or already past), the wait falls back to the length implied by `mfaTotalFailures`. That is `MFA_LOCK_MS / 1000` at 0 failures and double that at 19.
  - The message gives the wait in minutes, rounded up (`'15 minutes'` for a fallback wait, `'2 minutes'` for a 61 s lock).
- `describe('lockLengthMs')` checks that:
  - A table of totals maps to lock numbers: 0, 9 and 10 give 1; 11 and 19 give 2; 29 gives 3; 39 gives 4. The length is `MFA_LOCK_MS * 2 ** (k - 1)`.
  - Lengths are capped at `MFA_LOCK_MAX_MS` (checked at 99 and 10,000).
- `describe('rejectFactorsOff')` checks that the response is a 422 (not a 429) and that its message mentions a "backup code".

## Relationships
- `src/modules/account/services/two-factor-outcomes.ts`: the module under test, providing `rejectLocked` and `rejectFactorsOff`.
- `src/modules/account/two-factor/index.ts`: supplies `MFA_LOCK_MS`, `MFA_LOCK_MAX_MS` and `lockLengthMs`. `src/modules/account/two-factor/lockout.ts` is a neighbor in the same area, but the test imports only from the index.
- `src/modules/users/index.ts`: supplies the `UserDocument` type. `src/modules/users/model.ts` is a neighbor, but the test doesn't import it directly.
- `tests/support/stub.ts`: supplies `asStub` through the `@tests/stub` alias, which is used to build partial user objects.

## Notes
- The stub carries only the fields `rejectLocked` reads (`mfaLockedUntil`, `mfaTotalFailures`). If the function reads more fields, the stubs need updating.
- The 422 for `rejectFactorsOff` is deliberate: the test says waiting does not help and a backup code does.
