---
source: tests/cross-cutting/account-protection.test.ts
source_sha256: 01e17faabbfbeddba9e69137b754a0b00fb7e3f93c8a256f3b9a3b82f67b89d5
context_sha256: cbc348f294878f2a760c6b1137000fcb7117d91baeb45909f7d56284e8f38c47
generated_at: 2026-12-14T15:21:23.402607+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/account-protection.test.ts

## Purpose
Integration test, run through the real app and a real database, for the rule that protects staff accounts. A holder of a users key may change a plain customer's account. Changing an account that holds a staff role also requires `assign:Role`. Among the preset roles only the administrator has that permission, and no API key can hold it. The behavior is documented in `docs/modules/access.md#protecting-people`.

## Key elements
- `TENANT_ROLES` / `holdersOf(key)` / `managesRoles(role)`: derive callers from `PRESET_ROLES`. They keep tenant-scoped, assignable roles, find the roles that hold a key, and find the roles holding `assign:Role`.
- `outcomeOf(response)`: reduces a response to `ROLE_MANAGEMENT_REQUIRED`, `refused:<code>` (401/403) or `passed`.
- `send(bearer, request)`: sends a prepared `ProtectionRequest` with an Authorization header and a random `Idempotency-Key`.
- `inCapitalsOf(request, owner)`: upper-cases the account id in the URL. It asserts that the id actually changes.
- `runRow(row, callerRole, inCapitals?)`: runs one row as one role against five account kinds: customer, staff (`support`), admin, platform-only (`operator`) and self. It expects `passed` for customers. For the other kinds it expects `passed` if the caller manages roles, otherwise `ROLE_MANAGEMENT_REQUIRED`.
- Main `describe` block: loops over `PROTECTION_ROWS` and, for each row, checks:
  - at least one role holds the key;
  - each holder gets the expected outcomes;
  - non-role-managers get the same outcomes when the id is typed in capitals;
  - a `customer` caller is refused with `FORBIDDEN` by the key, not by the protection.
- API-key `describe` block:
  - A key with `update:User` reaches a customer but not an admin.
  - A key is refused its own minter on every row whose key is in `KEY_MINTABLE` (`update:User`, `ban:User`), in both id spellings.
  - A key with `ban:User` cannot deactivate an administrator whose id is typed in capitals, and the administrator stays `active`.
  - Minting a key with `assign:Role` fails with "mint failed in test setup".

## Relationships
- `tests/support/account-protection-rows.ts`: supplies `PROTECTION_ROWS`, `createOwner`, and the `Owner`, `ProtectionRequest` and `ProtectionRow` types that define each row's key, route and request.
- `src/kernel/permissions.ts`: supplies `PRESET_ROLES`, from which callers and key holders are derived.
- `tests/support/http.ts`: supplies `api` and `authenticateAsRole`.
- `tests/support/credentials.ts`: supplies `credentialHolding` (mints an API key) and `credentialOf` (resolves a key to its minter).
- `tests/support/setup-test-db.ts`: `setupTestDb()` provides the database.
- `src/modules/users/tests/factories.ts`: supplies `userRepository`, used to look up the minter and to check an account's `active` flag.
- `tests/support/contract.ts`: imported for its side effects only.

## Notes
- The row tests are generated from data, so a new row in `PROTECTION_ROWS` is covered automatically. A row whose key no role holds fails the "held by at least one role" test.
- Capitalised-id tests run only for roles that cannot manage roles, because a role manager passes in both spellings and the check would prove nothing.
- `delete:User` is session-only and so is excluded from `KEY_MINTABLE`.
- Mixed-case ids are a regression target: the tests check that a differently cased id still resolves to the same account, and to the minter's own account for keys.
