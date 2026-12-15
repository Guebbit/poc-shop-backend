---
source: scripts/scaffold/templates-contract.ts
generated_at: 2026-12-14T10:31:36.456908+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/templates-contract.ts

## Purpose
Generates the text of a scaffolded module's own `openapi.yaml` contract fragment. The output has the shape the root assembler completes, so the module's paths and tags reach the root bundle without extra wiring. It is a template: all spellings come from a `ModuleNames` object, and the module's tier chooses the tag's API-docs family.

## Key elements
- `openapiFragment(names, tier)` is the only export. It returns the YAML string. The output has these parts:
  - **Header and tag.** The tag's `x-family` is `TAG_FAMILY_OF_TIER[tier] ?? 'Other'`.
  - **Collection path** (`names.basePath`):
    - `get` lists a page, with `PageParam`, `PageSizeParam` and a `sort` query parameter.
    - `post` creates and returns `201` with a `Location` header.
  - **Item path** (`names.basePath/{id}`):
    - `get` reads.
    - `put` replaces.
    - `patch` merges. It accepts both `application/json` and `application/merge-patch+json`.
    - `delete` returns `204`.
  - **Local component schemas:**
    - `<Plural>Response`
    - `<Entity>Sort`
    - `<Entity>`
    - `<Entity>Actions`
    - `Create<Entity>Request`
    - `Replace<Entity>Request`
    - `Update<Entity>Request`
- `ROOT` is the relative path (`../../../shared/contracts/openapi.root.yaml`, resolved from a module folder) to the shared root contract's components. They are referenced for parameters, headers, responses, and the `Id` and `PaginationMeta` schemas.
- `errorResponse(status, component)` builds one indented `$ref` response line.
- Three error blocks are reused by the operations:
  - `KEYED_ERRORS` is 401, 403, 422.
  - `KEYED_ERRORS_WITH_NOT_FOUND` is 401, 403, 404, 422.
  - `PATH_ONLY_ERRORS` is 401, 403, 404.

## Relationships
- Imports `TAG_FAMILY_OF_TIER` from `scripts/contracts/fragments.ts` to map a tier to the tag's `x-family`.
- Imports the `ModuleNames` type from `scripts/scaffold/names.ts`. It uses the fields `kebab`, `entity`, `entityCamel`, `words`, `plural` and `basePath`.
- `scripts/scaffold/plan.ts` is a graph neighbor. This file does not import it, and nothing in this file shows how the two interact.

## Notes
- Each operation declares both `bearerAuth` and `apiKeyAuth`, with scopes of the form `read|create|update|delete:<Entity>`.
- The list and read-by-id operations carry `x-cache: private-no-cache`.
- Routes that take only a path id (read and delete on `{id}`) omit 422, since there is no body or query to fail. A malformed id is answered as 404.
- `Replace` requires `name` (a PUT replaces the whole representation). `Update` makes every field optional. In both, `notes` is nullable, and in `Update` null clears it.
- Reading by id returns the entity together with a server-decided `actions` object (`update`, `delete`). Clients render their controls from it.
- The YAML is hand-indented inside template literals. The 16-space indent in `errorResponse` must match the `responses:` nesting.
