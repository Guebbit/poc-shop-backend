---
source: src/modules/access/module.ts
source_sha256: 8309664ec322269fed87a96e65a235cad4e3a6eb0e7506d706ba56aaa7c929e8
context_sha256: ba3151fb4e970aeba9fa199d391aade7c792f003b339b5be0a1c202e0008e7fc
generated_at: 2026-12-14T11:23:07.627866+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/module.ts

## Purpose
Manifest entry for the `access` module, which owns tenants and memberships (the identity-and-access domain that `src/kernel/permissions.ts` and `src/kernel/ability.ts` query). It is deliberately routeless: nothing in the boilerplate creates a site or grants a role over HTTP, so there is no URL to mount. The file only declares the module and its personal-data handling.

## Key elements
- **Default export** — an object `satisfies AppModule` with `name: 'access'` and a single `personalData` entry. It declares no routes.
- **`personalData[0]` (section `'roles'`)**
  - `collect(subject)` calls `accessService.membershipsOf(subject.userId)` and maps each membership to `{ role, scope }`. It leaves out the tenant id on purpose. The deployment ships one site, so the id means nothing to a subject, and role and scope already answer "what can this account do" for Art. 15.
  - `erase({ userId }, session)` delegates to `accessService.eraseMemberships(userId, session)`. It runs inside the caller's hard-delete transaction.

## Relationships
- **`src/kernel/registry.ts`** — supplies the `AppModule` type that the manifest is checked against.
- **`src/modules/access/services/index.ts`** — supplies `accessService` (the barrel), which provides `membershipsOf` and `eraseMemberships`.
- **`src/modules/account/module.ts`, `src/modules/tasks/module.ts`, `src/modules/users/module.ts`** — peer module manifests. The header says every module that reads or assigns a role consumes access through the services barrel, not over HTTP.
- **`tests/integration/erasure.test.ts`** — an integration test that is probably related to the erasure hook. The file content doesn't show what it asserts.

## Notes
- Tenant and membership collections are owned outright by this module. Nothing is shared over HTTP.
- `erase` takes the caller's `session`, so membership removal commits or rolls back with the surrounding hard-delete.
- Rationale for being a module rather than kernel code lives in `./model.ts`. Authorization background is in `docs/understand/authorization.md#where-it-lives`.
