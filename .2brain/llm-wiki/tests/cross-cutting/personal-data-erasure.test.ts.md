---
source: tests/cross-cutting/personal-data-erasure.test.ts
source_sha256: a4a9353d75a0889dd23e97e58b64bdc33dcb2059cb24d4ae429ada860f76e6fb
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-14T15:27:44.417693+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/personal-data-erasure.test.ts

## Purpose
A guard test that makes sure any module storing rows about a user account declares how those rows are erased. A hard delete (GDPR Art. 17) runs every module's `personalData.erase` hook in one transaction, so a module with account data and no hook would silently leave a person's rows behind. The test checks that the declaration exists, not that it is correct. Each module's own tests cover correctness.

## Key elements
- `EXEMPT`: a map of module name to reason for modules that don't need an `erase` hook. It currently holds `users` (the cascade itself) and `audit-logs` (keeps `actorUserId` and `targetId` for the audit window). The comment says to add entries only with an argument.
- `NAMES_AN_ACCOUNT`: a regex that matches `ref: 'User'` or a `userId` / `…UserId` key, with an optional `?`, followed by `:`.
- `modulesHoldingUserRows`: computed at import time. It lists the directories under `MODULES_ROOT` whose `model.ts` exists and matches `NAMES_AN_ACCOUNT`, sorted.
- Test `finds the modules that hold rows about an account`: a non-vacuity check. `modulesHoldingUserRows` must contain (`arrayContaining`) `access`, `account`, `addresses`, `api-keys`, `cart`, `notifications` and `webhooks`, filtered to modules where `isDeployed(name)` is true.
- Test `%s declares an erase hook in its manifest` (`it.each`): runs for each detected module not in `EXEMPT`. It reads the module's `module.ts` and expects it to match `/personalData:/` and `/\berase:/`.

## Relationships
- Imports `isDeployed` and `MODULES_ROOT` from `@tests/paths`, which maps to `tests/support/paths.ts`. `MODULES_ROOT` is the folder scanned for modules. `isDeployed` decides which modules the floor assertion expects, so the shop's modules only count when deployed.

## Notes
- Files are read as text, not by importing modules. A module that fails to load therefore fails the check instead of dropping out of it.
- The floor is an exact list rather than `>= 1`, so a refactor that renames the ref fails the test instead of passing with nothing checked.
- `access`, `api-keys` and `webhooks` are caught by the plain `userId` pattern, which `ref: 'User'` alone missed.
- The check is textual. A match on `personalData:` and `erase:` anywhere in `module.ts` satisfies it.
- The per-module test reads `module.ts` with no existence check, so a detected module without one fails with a file read error.
