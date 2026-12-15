---
source: src/modules/access/model.ts
source_sha256: 1704e299862a6c6743a66588af9b1e84a7b61f95f8c2a9ebc4b509a6f3997c20
context_sha256: 6d6f0f0cac8fb4d17bbf2cb69372bd3fd3f8284370b868403e98940b1532c7cb
generated_at: 2026-12-14T11:22:57.008559+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/model.ts

## Purpose
Defines the two Mongoose collections of the authorization model: tenants (the sites) and memberships (who holds which role where). It is a routeless identity-and-access domain module. Several unrelated modules share it (`account`, `api-keys`, `users`, plus db scripts and scenarios), and it has real write invariants (see `./services/`). Role definitions are not stored here. They live in `shared/rules/authorization-roles.generated.yaml`, so the database holds only who has a role, never what a role grants.

## Key elements
- `TenantDocument`: a site with `slug` (unique, lower-cased, trimmed), `name`, and timestamps. A deployment holds exactly one tenant. Serving more clients means running another stack and database.
- `MembershipDocument`: one person holding one role in one place, with these fields:
  - `userId`: lower-cased by the schema.
  - `tenantId`: `string | null`. `null` means a platform membership.
  - `role`: lower-cased and trimmed.
  - `scope`: an `AuthorizationScope`, validated against `AUTHORIZATION_SCOPES`.
- `tenantModel` / `membershipModel`: the registered Mongoose models, named `'Tenant'` and `'Membership'`.
- `TenantModel` / `MembershipModel`: the types of those two models.
- Membership indexes:
  - Unique `{ userId, tenantId, scope }`: one membership per person per place.
  - `{ userId }`: the per-request resolver lookup.
  - `{ tenantId, role }`: finding the holders of a role in a site, such as the audience for a staff notice.

## Relationships
- Imports `AUTHORIZATION_SCOPES` and `AuthorizationScope` from `@types` (`src/types/index.ts`) for the `scope` enum and type.
- `src/modules/access/index.ts`, `src/modules/access/repository.ts` and `src/modules/access/services/memberships.ts` sit in the same module and are its neighbors in the graph. This file only defines the schemas and models, so the persistence and write-invariant logic must live in them.
- `src/modules/access/tests/factories.ts` and `tests/integration/scenarios/demo-restore.test.ts` are also neighbors, and they presumably build or restore these documents. The file itself shows no interaction with them.

## Notes
- The schema lower-cases `userId` so ids that differ only in case resolve to the same account. Mongoose applies the setter to query filters, `$in` and upserts, but not to regular expressions.
- The unique index on `{ userId, tenantId, scope }` is deliberate. Two rows for the same pair would give the resolver two conflicting answers.
- `tenantId` is `null` for platform-scope memberships. The caller carries the same `null` in that scope.
- `permissions.ts`, `ability.ts` and `src/kernel/access/query.ts` stay in the kernel because the route guard is kernel code. This module is the domain they query.
