---
source: src/modules/users/services/lookups.ts
source_sha256: 50d7c701a87365cf35aadf0aba8827f812470d96146cffc030a3222349db7b38
context_sha256: e29424f15907571204793518e687e1909c6fb506459c8677c6ff506c8643d256
generated_at: 2026-12-14T14:40:03.339528+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/lookups.ts

## Purpose
The read side of the `account` end of the shared kernel. It exposes named, thin pass-through lookups over `userRepository`. Each function is named for the question it answers (login, OAuth link, email collision, and so on). It deliberately exposes no raw `save`, `build`, `create` or arbitrary-filter read, so a sibling module can't use the barrel as a general-purpose write handle.

## Key elements
- `findAuthenticatableById(id)`: returns an authenticatable account by id. The query already excludes inactive and soft-deleted accounts.
- `findByIdWithCredentials(id, session?)`: returns the hydrated document with every `select: false` field loaded (password, tokens, 2FA). If a Mongoose `ClientSession` is passed, the read joins that transaction.
- `findForLogin(email)`: returns the account attempting an email/password login, including the password hash. It calls `userRepository.findForSignInByEmail` with `new Date()`.
- `findByOAuthIdentity(provider, providerId)`: returns the credentialed account already linked to a federated identity. It loads `select: false` fields so a 2FA login challenge can be built from `user.twoFactorMethods`. It calls `userRepository.findForSignInByOAuthIdentity` with `new Date()`.
- `findByIdWithPendingEmail(id)`: loads the `select: false` `pendingEmail`. It is used by `GET /account`, the email-change view and the sign-in views.
- `emailOrPendingEmailTaken(email, excludingId)`: a request-time collision check. The unique indexes do the check at swap time.
- `emailTaken(email)`: returns `Promise<boolean>`. It is signup's duplicate-email pre-check.

## Relationships
- Imports `userRepository` from `../repository` (`src/modules/users/repository.ts`). Every function delegates to it, and the file holds no query logic of its own.
- It sits in `services/`, alongside `index.ts` (the barrel these lookups are published on) and `export-profile.ts`. This file's content doesn't show how those two use it.
- `src/modules/users/friends/account.ts` is the `account` end of the shared-kernel relationship this file documents. The file's content doesn't show what that file imports.

## Notes
- `findForLogin` and `findByOAuthIdentity` pass the current time to the repository. Deactivated or soft-deleted accounts are excluded, except an owner-scheduled deletion still inside its grace period. That account is returned so sign-in can offer a restore, so callers must tell the two cases apart with `isAuthenticatable` and `isRestorable`.
- The file's doc comment states that write operations are not exposed as repository pass-throughs. Each write takes only the fields its one caller has and does only the one mutation its name promises.
