---
source: tests/support/account-protection-rows.ts
source_sha256: cc775dc49730f57b7def03d4ce7682f02882805d0236afb7a2e08a8d915f7f96
context_sha256: 6d5026eba8647a6910acaefeac3d64c881ea160d07ec488f394bb5124eb35e1a
generated_at: 2026-12-14T15:57:15.610638+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/account-protection-rows.ts

## Purpose
Single source of truth for the write routes on `users` that act on another person's account, shared by two test suites so they cannot disagree about which routes the staff-account protection covers. Each row names a route, the permission key it requires, and how to build a request aimed at a given account. A new write route on `users` must be added either as a row here or to `UNOWNED_WRITES`, otherwise the route sweep fails.

## Key elements
- `Owner` — the target of a request: `user` (a `UserDocument`) and `role` (staff role name, or `null` for a plain customer or a platform-only account with no tenant role).
- `ProtectionRequest` — a ready-to-send request: `method` (`put | patch | post | delete`), `url` with the id filled in, optional `body`.
- `ProtectionRow` — `route` (formatted `${module} ${METHOD} ${path}`, as `effectiveRouteTable` names it), `key` (the permission key the route needs), and `prepare(owner)` which builds the request.
- `onUser(method, suffix, body?)` — internal helper that builds a `prepare` function targeting `/users/${owner.user.id}${suffix}`.
- `PROTECTION_ROWS` — seven rows:
  - `update:User`: `PUT /:id` and `PATCH /:id`, both with body `{ username: 'protection-check' }`.
  - `delete:User`: `DELETE /:id`, `DELETE /:id/hard`, `POST /:id/restore`.
  - `ban:User`: `POST /:id/activate` and `POST /:id/deactivate`.
- `UNOWNED_WRITES` — a map from route name to the reason it has no account for the protection to judge: `POST /search` (a read), `POST /` (creates an account), and `POST /:id/assign-role` / `POST /:id/revoke-role` (judged by the `assign:Role` grant).
- `createOwner(name, role, platformRole?)` — creates a verified user with email `${name}@owners.test` and username `name`, holding `role` in the tenant. If `platformRole` is given, it also seeds a platform membership. Returns an `Owner`.

## Relationships
- Drives `tests/cross-cutting/account-protection.test.ts`, which sends the rows' requests through the real app.
- `tests/cross-cutting/account-protection-routes.test.ts` holds the `users` route table to `PROTECTION_ROWS` and `UNOWNED_WRITES`.
- `createOwner` uses `createUser` from `src/modules/users/tests/factories.ts` and `seedMembership` from `src/modules/access/tests/factories.ts`.
- Imports the `UserDocument` type from `src/modules/users` (`index.ts`).

## Notes
- Row names must match the real route table's spelling, so the count and the `route` strings both matter.
- The `body` passed to `onUser` is evaluated lazily per owner. Bodiless routes yield `body: undefined`.
- For `createOwner`, the platform membership is seeded with a `null` tenant and scope `'platform'`.
