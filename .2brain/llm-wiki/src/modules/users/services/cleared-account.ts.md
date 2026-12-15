---
source: src/modules/users/services/cleared-account.ts
source_sha256: b764373b42c5e8307ab7258bfb51ac8c435cb9f0b33d02f805d87aae1fd284e1
context_sha256: de34ea9553464c599129e19e1c2140ecedb374e127cb77a0f85506bb21e4ba15
generated_at: 2026-12-14T14:38:52.844172+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/cleared-account.ts

## Purpose
Provides the shared opening step for staff actions on a user account: load the account, return 404 if it doesn't exist, and return 403 if the caller isn't allowed to manage a staff account. It is centralized so the checks can't drift between copies, since a drifted copy would be a privilege bug.

## Key elements
- `withClearedAccount(id, context, next)`: the only export. It loads the user by `id` through `userRepository.findById`.
  - If no user is found, it returns a 404 reject with the `users.not-found` message.
  - Otherwise it calls `accessService.roleProtectedRefusal(context, user.id)`. If that returns a refusal, the refusal is returned. If not, it runs `next(user)` and returns its result.
  - Return type is `Promise<T | ResponseReject>`. `next` may be sync or async and may itself return a reject.
  - The doc comment names the refusal as 403 `ROLE_MANAGEMENT_REQUIRED`. The code only passes through whatever `roleProtectedRefusal` returns.

## Relationships
- `src/infrastructure/http/response.ts`: supplies `generateReject` (builds the 404) and the `ResponseReject` type.
- `src/infrastructure/i18n/index.ts`: supplies `t` for the not-found message.
- `src/modules/access/index.ts`: supplies `accessService`, whose `roleProtectedRefusal` makes the staff-role decision.
- `src/modules/users/repository.ts`: supplies `userRepository`, used to load the account.
- `src/modules/users/model.ts`: supplies the `UserDocument` type passed to `next`.
- `src/types/index.ts`: supplies the `CallerContext` type.
- Sibling services in `services/` (`activation.ts`, `remove.ts`, `update.ts`) are neighbors in the graph. They are likely callers, but the file itself doesn't show this.

## Notes
- The check uses the loaded account's id (`user.id`), not the raw `id` string from the caller. An id typed in capitals still loads the same account but would miss string comparisons.
- A missing account is returned as a reject rather than thrown, because a thrown miss can't be told apart from a database error.
- It is marked `@internal` and deliberately unpublished. A sibling that got the loaded account some other way would skip the staff-role protection.
- See `docs/modules/users.md#soft-delete-vs-erasure`.
