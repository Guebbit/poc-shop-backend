---
source: src/modules/access/module.ts
source_sha256: 8309664ec322269fed87a96e65a235cad4e3a6eb0e7506d706ba56aaa7c929e8
context_sha256: a3363009fddf349cfeb2ebd08d4999f74942aec9af781f2afb4170f571c3ec1b
generated_at: 2026-12-19T11:09:48.547083+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/module.ts

## Purpose
Manifest entry for the `access` module, which owns tenants and memberships (the identity-and-access domain that `src/kernel/permissions.ts` and `src/kernel/ability.ts` query). It is deliberately routeless: nothing in the boilerplate creates a site or grants a role over HTTP, so it exposes no URL. It is still a module (rather than kernel code) because it owns its own collections and takes part in personal-data export and erasure. The module owns the tenant and membership collections, and every other module that reads or assigns a role goes through its barrel.

## Key elements
- **Default export** – an object `satisfies AppModule` with `name: 'access'` and a `personalData` array. It declares no routes.
- **`personalData` section `'roles'`**
  - `collect(subject)` calls `accessService.membershipsOf(subject.userId)` and maps each membership to `{ role, scope }`. It omits the tenant id on purpose. The deployment ships one site, so the id means nothing to the subject, and role and scope already answer "what can this account do" for Art. 15.
  - `erase({ userId }, session)` calls `accessService.eraseMemberships(userId, session)`. It runs inside the caller's own hard-delete transaction.

## Relationships
- `@kernel/registry` (`src/kernel/registry.ts`): supplies the `AppModule` type that the manifest is checked against.
- `./services` (`src/modules/access/services/index.ts`): supplies `accessService`, which does the actual membership reads and erasure.
- `src/modules/access/authorization.yaml`: sits next to the module in the graph, but this file does not reference it.
- `src/modules/account/module.ts` and `src/modules/api-keys/module.ts`: peer modules. This file does not import them. They are presumably consumers of the access barrel.
- `tests/integration/erasure.test.ts`: a related integration test for the erasure flow. This file's `erase` hook is the part it would exercise.

## Notes
- The tenant id is excluded from the export, so don't add it to `collect` without revisiting that decision.
- `erase` receives the caller's `session`, so the membership deletion joins the hard-delete transaction. The service call has to use that session.
- The module comment points to `./model.ts` for why a routeless module still counts as a module, and to `docs/understand/authorization.md#where-it-lives`.
