---
source: src/modules/users/services/personal-data-subject.ts
generated_at: 2026-12-14T14:40:34.280679+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/personal-data-subject.ts

## Purpose
Builds the `PersonalDataSubject` that identifies who a data export or an erasure is about, derived from the stored user account. It centralizes this so the export (`account`) and the erasure cascade give every module the same subject.

## Key elements
- `personalDataSubjectOf(user, erasedAt?)` — Synchronous. Returns `{ userId, email, emailVerified }`, where `userId` is `String(user._id)` and `emailVerified` is `Boolean(user.verifiedAt)`. Adds `erasedAt` only when provided (a repeat erasure on a restored database, carrying the original erasure date).
- `erasureSubjectOf(user, erasedAt?, session?)` — Async. Starts from `personalDataSubjectOf`, then reads the user via `userRepository.findByIdWithEmailsInFlight(user.id, session)` to add `pendingEmail` and `previousEmail` when present. `session` is the erasure's transaction, if any.
- `addressesOf(subject)` — Returns the subject's `email`, `pendingEmail` and `previousEmail`, with empty values dropped, each passed through `normalizeEmail`, and duplicates removed. Used to match held jobs against an erased account.

## Relationships
- `src/kernel/registry.ts` — Supplies the `PersonalDataSubject` type that all three functions produce or consume.
- `src/modules/users/model.ts` — Supplies the `UserDocument` type taken as input.
- `src/modules/users/repository.ts` — The `userRepository` it calls loads the `select: false` email fields for erasure subjects.
- `src/infrastructure/persistence/normalize-email.ts` — `normalizeEmail` is used by `addressesOf`.
- The file's header names the erasure cascade (`./remove.ts`, i.e. `src/modules/users/services/remove.ts`) and the export (`account`) as the two consumers. `src/modules/account/services/export-job.ts` is a graph neighbor, but this file doesn't show how it uses these functions.
- The Zammad integration and GDPR tests, `src/modules/users/services/index.ts` and `src/modules/users/services/own-account.ts` are graph neighbors. Nothing in this file shows how they interact with it.

## Notes
- `emailVerified` lets a section that matches rows by address answer only for an account that proved the address, since anyone can sign up with a stranger's address.
- `pendingEmail` and `previousEmail` appear only on erasure subjects. Exports must not match on them, because `pendingEmail` was never proved.
- Both extra addresses are `select: false` on the model, so `erasureSubjectOf` needs the extra repository read, which can use the erasure's session.
- If the extra read returns nothing, the result is the plain subject without the extra addresses.
