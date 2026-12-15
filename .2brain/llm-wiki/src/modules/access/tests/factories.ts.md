---
source: src/modules/access/tests/factories.ts
source_sha256: eb58f1ad9b99c4fb9edbf2a4d079eba6a50d990afb94a6b241ee1f6f0b3a2141
context_sha256: 38cc60c060e028c17ac64976b1a3b2ce0437dfa995d92f283d9629ac950366c9
generated_at: 2026-12-14T11:24:42.685905+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/tests/factories.ts

## Purpose
The test-side entry point into the `access` module's storage, for use by sibling modules' tests. Their import boundary refuses direct imports of `../model` and `../audit`. They get the membership model, the audit action names and a membership seeder from here instead.

## Key elements
- `membershipModel` — re-export of the membership model from `../model`. A sibling test can spy on a write here to force a role grant to fail.
- `accessAuditActions` — re-export from `../audit`. Tests can assert on the real audit action names.
- `seedMembership(userId, tenantId, scope, role)` — places a person in a site (`tenantId`) or at platform level (`null`) with a role, and returns a `Promise<MembershipDocument>`. It does the following:
  - It calls `validateGrant(scope, role, [ASSIGN_RULE])` from `../services/grants`, which checks that the role is one the model declares.
  - It then persists the validated role (which it calls `lowered`) through the repository's `upsertRole`.

## Relationships
- `src/modules/access/repository.ts`: `seedMembership` writes through the membership repository exported from there.
- `src/modules/access/services/grants.ts`: supplies `validateGrant` and `ASSIGN_RULE` for the role check.
- `src/modules/access/model.ts` and `src/modules/access/audit.ts`: the sources of the two re-exports. `MembershipDocument` is imported as a type from the model.
- The graph lists several sibling test files as neighbors. These include the integration tests for `access`, `account`, `api-keys`, `payments` and `returns`, the `users` contract and atomicity tests, `src/modules/users/tests/factories.ts` and `scenarios/access-model.ts`. This file's content doesn't show how each one uses it.

## Notes
- `seedMembership` takes no granter, on purpose. It is meant for seeders, migrations and fixtures, which have nobody to escalate from. `assignRole` requires a granter, because an optional one made "no granter" mean "no check".
- The role is still validated, so a typo in a fixture fails loudly instead of seeding a member who can do nothing.
- Validation runs inside a promise chain, so an invalid role rejects the returned promise instead of throwing synchronously.
