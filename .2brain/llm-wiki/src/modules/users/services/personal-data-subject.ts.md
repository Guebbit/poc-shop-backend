---
source: src/modules/users/services/personal-data-subject.ts
source_sha256: f35f129de5704d9f9f324ce35d71255608656d48aa55e2a2e2b28e8e3f2cb32e
context_sha256: 5bf2658b8ed723531ddb177bdf021f7b1a8b030fc3171158c7581d15f9672fba
generated_at: 2026-12-15T06:33:05.209383+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/personal-data-subject.ts

## Purpose
Builds the `PersonalDataSubject` that identifies whom a data export or an erasure is about, read from the stored user account. Keeping this in one place means the export (`account`) and the erasure cascade (`remove`) pass every module the same subject.

## Key elements
- `personalDataSubjectOf(user, erasedAt?)`: Synchronous. Returns `{ userId, email, emailVerified }` from a `UserDocument`. `emailVerified` is `Boolean(user.verifiedAt)`. `erasedAt` is included only when given, for a repeat erasure on a restored database.
- `erasureSubjectOf(user, erasedAt?, session?)`: Async. Extends the base subject with `pendingEmail` and `previousEmail` when the account has them. It reads these through `userRepository.findByIdWithEmailsInFlight(user.id, session)`, optionally inside the erasure's transaction (`ClientSession`).
- `addressesOf(subject)`: Returns every address the account was reachable at (`email`, `pendingEmail`, `previousEmail`). Falsy values are dropped, the rest are normalised with `normalizeEmail`, and duplicates are removed. Held mail jobs are matched against this list.

## Relationships
- `src/kernel/registry.ts`: supplies the `PersonalDataSubject` type that all three functions produce or consume.
- `src/modules/users/repository.ts` (`userRepository`): `erasureSubjectOf` calls `findByIdWithEmailsInFlight` to read the hidden email fields.
- `src/modules/users/model.ts`: supplies the `UserDocument` type for the account argument.
- `src/infrastructure/persistence/normalize-email.ts`: `addressesOf` uses `normalizeEmail` to normalise addresses.
- `src/modules/account/services/export-job.ts` and `src/modules/users/services/remove.ts`: the module header names the export (`account`) and the erasure cascade (`remove`) as the two flows that share the subject. The file itself doesn't import either.
- `src/modules/users/services/index.ts`, `src/modules/users/services/own-account.ts` and the Zammad tests (`src/modules/zammad/tests/integration/export.test.ts`, `src/modules/zammad/tests/integration/personal-data.test.ts`, `src/modules/zammad/tests/real-zammad/gdpr.test.ts`) are graph neighbors. Nothing in this file shows how they use it.

## Notes
- `emailVerified` lets sections that match rows by email address answer only for accounts that proved the address, since anyone can sign up with someone else's email.
- `pendingEmail` and `previousEmail` are added only for erasure. The code comment says an export must not match on them because `pendingEmail` was never verified. Both fields are `select: false` on the model, which is why `erasureSubjectOf` re-reads them.
- `erasureSubjectOf` omits `pendingEmail` or `previousEmail` from the subject when the re-read returns nothing for it.
