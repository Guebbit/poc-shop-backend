---
source: src/modules/access/repository.ts
source_sha256: 374e41a3f80633f8b8270662d5a43dff266ba01dfb8f0d3c592b7019a02e4db5
context_sha256: 772f6bd68a3823d9f60833cd04e0495d5e7690441bb09880e55b9a13f2d12968
generated_at: 2026-12-14T11:23:31.180090+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/repository.ts

## Purpose
The single data-access layer for the tenant and membership collections. It only shapes Mongoose queries. Invariants and business rules live in `./services/`.

## Key elements
- **`tenantRepository.upsertBySlug(slug, name, id?)`** creates a tenant or returns the existing one, keyed on `slug`.
  - It uses `$setOnInsert` only, so an existing tenant keeps its `slug`, `name` and `_id`, even if the caller passes different values.
  - The optional `id` becomes `_id` only on insert, so a fixed id survives reseeding.
  - It always resolves a document, never `null`.
- **`membershipRepository`** holds the membership queries. A membership is a user's role in a place, identified by `userId`, `tenantId` (nullable) and `scope` (`AuthorizationScope`).
  - `findByUserId(userId)` returns every membership the user holds.
  - `findOne(userId, tenantId, scope)` returns one row or `null`.
  - `upsertRole(userId, tenantId, scope, role, session?)` creates or overwrites the role with `$set`. It always resolves a document.
  - `deleteById(id, session?)` deletes one row by `_id`.
  - `deleteByUserId(userId, session?)` deletes all of a user's rows, for a hard-delete cascade.
  - `findByUserIds(userIds, tenantId, scope)` is the batched version of `findOne`.
  - `findUserIdsByRoles(tenantId, roles)` returns the distinct `userId`s holding any of the roles in a tenant. It is fixed to `scope: 'tenant'` and uses the `{ tenantId, role }` index.

## Relationships
- **`src/modules/access/model.ts`**: provides `tenantModel`, `membershipModel`, `TenantDocument` and `MembershipDocument`. Every query goes through these.
- **`src/types/index.ts`** (imported as `@types`): supplies the `AuthorizationScope` type used in method signatures.
- **`src/modules/access/services/memberships.ts`**: carries the invariants this file leaves out. Its writes pass in a `ClientSession` so they run inside account create, update and hard-delete transactions.
- **`src/modules/access/tests/factories.ts`** and **`src/modules/access/tests/integration/access.test.ts`**: neighbors in the graph. Nothing in this file shows how they use it.

## Notes
- The optional `session` parameter on `upsertRole`, `deleteById` and `deleteByUserId` lets the caller join its transaction. The read methods take no session.
- `tenantId` is `string | null` in the membership queries. `findUserIdsByRoles` takes a non-null `string`.
- The module doc points to `docs/understand/authorization.md#the-model` for the authorization model.
