---
source: src/modules/account/two-factor/methods/totp.ts
source_sha256: 2ced05bdea03e9aa768202189c0d064c5821ea18ea0b5deb05a311043807df27
context_sha256: f7f0871feaa646db802c801151385a811fed0a638c20e8052f745b989d6bb654
generated_at: 2026-12-14T12:01:49.346265+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/two-factor/methods/totp.ts

## Purpose
Registry adapter for the authenticator-app (TOTP) two-factor method. It is a "device" method: it delivers nothing. It mints a secret at setup and checks the six-digit code an authenticator app derives from that secret. The crypto lives in the sibling `src/modules/account/two-factor/totp.ts`.

## Key elements
- **`totpMethod`** (exported `TwoFactorMethodHandler`):
  - `name: 'totp'` and `delivers: false`.
  - `available()` always returns `true`.
  - `eligibility()` returns `{ enrollable: true }`.
  - `target()` returns `undefined`.
  - **`setup(user, entry)`**:
    - Generates a fresh base32 secret with otplib's `generateSecret`.
    - Stores the encrypted secret on `entry.secret`, bound to `String(entry._id)`.
    - Returns `{ method, delivers, secret, otpauthUri }`. The URI comes from `buildOtpauthUri(secret, user.email)`.
  - **`verify(user, entry, code)`**:
    - Returns `'unread'` if the entry has no secret.
    - Otherwise decrypts the secret and calls `verifyTotpCode(secret, code, entry.lastUsedStep)`.
    - An invalid code returns `'missed'`.
    - A valid code then goes through `accountUserService.claimTotpStep(user.id, entryId, timeStep)`. A successful claim sets `entry.lastUsedStep` and returns `'matched'`. A failed claim returns `'missed'`.
- **`reportUnreadable(user, error)`** (internal): logs an error that includes the user id but not the secret. It also records the error on the active span, increments `authTwoFactorSecretUnreadableTotal`, and resolves `'unread'`.

## Relationships
- `../registry`: supplies the `TwoFactorMethodHandler` type that `totpMethod` implements.
- `../totp` (`src/modules/account/two-factor/totp.ts`): provides `buildOtpauthUri`, `encryptTotpSecret`, `decryptTotpSecret` and `verifyTotpCode`. This file adds no crypto of its own.
- `@modules/users/friends/account` (`accountUserService`): `claimTotpStep` performs the replay-protection write.
- `@modules/users` (`UserDocument`): the user type.
- `@infrastructure/adapters/logger`: logs unreadable secrets.
- `@infrastructure/observability/tracer`: `recordErrorOnActiveSpan` records the decryption error.
- `../../metrics`: the `authTwoFactorSecretUnreadableTotal` counter.
- `src/modules/users/model.ts` is a graph neighbor, but nothing in this file's content shows a direct interaction with it.

## Notes
- **Replay protection:** the step claim is a conditional write in which only a later step wins. Two concurrent requests carrying the same code cannot both pass, and the loser gets `'missed'`.
- **Decryption failure:**
  - If the entry is enrolled (`enrolledAt` is set), the failure is reported through `reportUnreadable` and resolves `'unread'`. Other factors can then be tried.
  - If the entry is not enrolled (a `/confirm` call), the error is rethrown, so it does not look like a wrong code.
- **Error scope:** the second handler of the `.then` pair only catches decryption errors. A failed `claimTotpStep` still propagates.
- **`entry._id`:** it is assumed to exist when `setup` runs, because `two-factor-enrollment.ts` pushes the entry first. It is used as the binding value for encryption and decryption.
