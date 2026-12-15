---
source: src/modules/account/tests/contract/account-view.contract.test.ts
source_sha256: 5f09b751c2f6e09f536daa4153461619fcbf687f8cf9d5962a90f039730ca0f3
context_sha256: 212d73a17d0a28283948777ece66878a8d1598fa6e8d7f6c308e2f1228ac0811
generated_at: 2026-12-14T11:43:56.756612+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/contract/account-view.contract.test.ts

## Purpose
Contract tests for `GET /account`. They check that the abilities a client receives are the same rules the server enforces. The tests pack the rules on the server, unpack them as a browser would, and then query the rebuilt ability. They don't just check the response shape. The goal is to catch a client-side copy of the policy drifting from the server's, which would show up as a rendered button that returns 403.

## Key elements
- `abilityFrom(body, scope)`: rebuilds one scope's (`tenant` or `platform`) CASL `MongoAbility` from the wire payload with `unpackRules` and `createMongoAbility`. The scopes are never merged.
- `describe('GET /account abilities')`: covers the base response.
  - A staff member (`editor`) can read only their own `Note` rows.
  - A tenant `admin` can delete notes in their tenant.
  - The tenant and platform lists stay separate. The platform ability can read `ObservabilitySnapshot` and the tenant one cannot.
  - A caller with no platform membership gets `platform: []`, not an absent field.
  - `abilities.version` equals `permissionModelVersion(PERMISSION_RULES ids)`.
  - `grantableRoles` for an admin includes `manager`, `moderator` and `admin`, but not `operator` or `customer`.
  - The removed `subjects` property is absent.
  - `activity.lastActiveAt` is a string, and a customer has no `idleTimeoutSeconds`.
  - `PATCH /account` accepts an earlier read's ETag (`If-Match`) and returns 200. The ETag matches `/^"\d+\.[\w-]+"$/`. A later read changes only the body part of the tag, so the write passes.
  - `PATCH /account` with an ETag read before an `assign-role` change returns 412, because a role change moves the edit part of the tag.
- `describe('GET /account with a module’s part')`: covers extra response parts that modules contribute through `setAccountViews`.
  - A part's members, such as `purchaseHold`, are merged into the response beside the abilities.
  - If a part rejects, the whole request returns 500 with no `abilities` in the body. The `logger.error` call is mocked to silence it.
  - `afterEach` resets the parts with `setAccountViews([])` and calls `jest.restoreAllMocks()`.

## Relationships
- `tests/support/http.ts` (`@tests/http`): supplies `api()`, `authenticateAs` and `authenticateAsRole` for authenticated requests.
- `tests/support/contract.ts` (`@tests/contract`): imported for its side effects to set up the contract suite.
- `tests/support/setup-test-db.ts` (`@tests/setup-test-db`): `setupTestDb()` prepares the test database.
- `src/kernel/permissions.ts` (`@kernel/permissions`): provides `permissionModelVersion` and `PERMISSION_RULES`, which the version assertion uses.
- `src/modules/account/session/account-view.ts`: provides `setAccountViews`, which installs or clears module-contributed response parts.
- `src/infrastructure/adapters/logger.ts` (`@infrastructure/adapters/logger`): the `logger` export is spied on (its `error` method is mocked) in the rejecting-part test.
- `tests/support/api.ts` is a graph neighbor, but this file doesn't visibly import it. It reaches `api()` through `@tests/http`.

## Notes
- The tests rely on seeded fixtures. For example, the `admin` caller from `authenticateAs` has both tenant and platform (operator) memberships, and the scope-separation test depends on that.
- In the rejecting-part test, the user signs in before `setAccountViews` is called. The sign-in response also carries the account view, so installing the failing part first would break sign-in.
