---
source: tests/contract/etag-on-every-answer-core.test.ts
source_sha256: c0f042555147bc796577902b57e6a5d1e298b1089827fcb69899c4f00d2a4c62
context_sha256: e81062503427aa4c7616e00c296b330764b61fadc5b587ed2c36db082f44133d
generated_at: 2026-12-14T15:17:52.122998+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/etag-on-every-answer-core.test.ts

## Purpose
Contract test proving that every create, restore or action on the core resources (users, notes, webhook subscriptions, languages and the caller's own account) answers the resource's real ETag and names the resource in `Content-Location` (RFC 9110 §8.8.3, §15.3.2, §6.4.2 rule 7). The next edit can then use that tag as `If-Match` without a prior read. It is the twin of `tests/contract/etag-on-every-answer.test.ts`, which covers the shop doors (products, orders). It uses the same branches and the same shared census, so the rule stays proved when the shop modules are stripped.

## Key elements
- `targetOf()`: creates a fresh user (`target@example.com`) and returns its id as a string.
- `userDoor(name, path, body?)`: builds a `Door` where an admin posts to `/users/{id}{path}` on a fresh user.
- `userAfter(name, setup, path)`: same, but first deactivates (`POST /users/{id}/deactivate`) or deletes (`DELETE /users/{id}`) the user. It is used for activate and restore.
- `languageDoor(name, move)`: registers locale `pt` as admin, deactivates it first when the move is `activate`, then posts `/locales/pt/{move}`.
- `CORE_DOORS`: the list of `Door` entries. Each `run()` returns `{ answer, resource, bearer, edit }`. It covers:
  - user create, assign-role, revoke-role, deactivate, activate and restore;
  - note create, publish, archive and unarchive;
  - webhook subscription create, secret rotation, disable and enable;
  - locale create, activate and deactivate;
  - account email-change.
- `CORE_DOOR_OPERATIONS`: maps each door name to its OpenAPI operation id (e.g. `createUser`, `restoreUserById`, `requestEmailChange`). The comment says the contract walk holds the spec to it.
- `NOT_REPEATED_BY_A_GET`: doors whose body no GET repeats byte for byte. These are the subscription create and rotation, which carry the one-time secret, and the account email-change, because the account read changes its digest on every call (`lastActiveAt`).
- First `describe` (`it.each(CORE_DOORS)`): asserts status < 300 and that `Content-Location` equals the resource. It then PATCHes the resource with `If-Match` set to the answer's `etag` and the door's edit body, and expects 200. The comment notes that Express's byte-hash tag would give 412.
- Second `describe`: the answer is what a GET on its `Content-Location` returns right after (RFC 9110 §8.7). It filters `CORE_DOORS` against `NOT_REPEATED_BY_A_GET`, and its body is cut off in the visible content.

## Relationships
- `@tests/etag-answers` (`tests/support/etag-answers.ts`): supplies the shared census: `Door`, `EDITS` (per-resource PATCH bodies for user, note, subscription, language and account), `post`, and `taggedWrites`.
- `@tests/http` (`tests/support/http.ts`): supplies `api()`, `authenticateAs` and `authenticateAsRole`, which produce the bearer tokens (admin, manager).
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` sets up the test database.
- `@modules/users/tests/factories` (`src/modules/users/tests/factories.ts`): `createUser` seeds the target user. `PLAIN_PASSWORD` is imported too.
- `@tests/contract` (`tests/support/contract.ts`): imported for its side effects, to enable the contract checks.
- `tests/support/api.ts` and `tests/support/zammad-stub.ts` are graph neighbors, but the visible content shows no direct use of them.

## Notes
- Door names are the keys of `CORE_DOOR_OPERATIONS`, so renaming a door requires updating both maps.
- Creates and subscription doors derive the resource path from the `Content-Location` header of the answer or of a prior create, not from a hard-coded id.
- Webhook doors authenticate as the `manager` role. The others authenticate as `admin`.
