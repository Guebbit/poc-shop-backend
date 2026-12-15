---
source: scripts/scaffold/templates-contract.ts
source_sha256: 145f6fdaabeea19bec326809ad2dfed70cc39cd887b0b903122a4a340dfccd57
context_sha256: bf07c50c61a7baedd4b602ff6db3686ac2fed8143d8982cae3fe16a4eade3334
generated_at: 2026-12-15T06:00:41.118594+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/templates-contract.ts

## Purpose
Generates the per-module `openapi.yaml` text for a scaffolded module. The output is a self-contained OpenAPI 3.1 fragment: tags, CRUD paths, and the schemas only those paths use. It is shaped so the root assembler can complete it, and paths and tags reach the root bundle without extra wiring.

## Key elements
- `openapiFragment(names, tier)` is the only export. It returns the YAML string for one module:
  - **Tag:** the tag is named after the entity. Its `x-family` comes from `TAG_FAMILY_OF_TIER[tier]`, or `'Other'` if the tier isn't found.
  - **Collection path (`names.basePath`):** the `get` operation lists, with shared page and page-size params plus a `sort` query. The `post` operation creates and returns a `Location` header.
  - **Item path (`names.basePath/{id}`):** `get`, `put` (replace), `patch` (merge) and `delete`.
  - **Schemas:** `<Plural>Response`, `<Entity>Sort`, `<Entity>`, `<Entity>Actions`, `Create<Entity>Request`, `Replace<Entity>Request` and `Update<Entity>Request`.
- `ROOT` is the relative path to `shared/contracts/openapi.root.yaml`. All shared components are referenced through it.
- `errorResponse(status, component)` renders one indented `$ref` line for a responses map.
- `KEYED_ERRORS` is 401, 403 and 422. `KEYED_ERRORS_WITH_NOT_FOUND` is 401, 403, 404 and 422. `PATH_ONLY_ERRORS` is 401, 403 and 404.

## Relationships
- `scripts/contracts/fragments.ts` provides `TAG_FAMILY_OF_TIER`, which maps a tier to the API-docs family of the module's tag.
- `scripts/scaffold/names.ts` provides the `ModuleNames` type. The template uses these fields: `kebab`, `entity`, `entityCamel`, `words`, `plural` and `basePath`.
- `scripts/scaffold/plan.ts` is a graph neighbor. This file doesn't import it, and it is presumably the consumer that writes the generated fragment into a module.

## Notes
- **Security:** each operation has bearer and API-key security entries with scopes of the form `read|create|update|delete:<Entity>`.
- **Caching:** the list and get-by-id operations carry `x-cache: private-no-cache`.
- **PUT vs PATCH:** `put` follows RFC 9110 semantics. `name` is required and omitted optional fields are cleared. `patch` follows RFC 7396. Every field is optional, `null` clears `notes`, and the endpoint accepts both `application/json` and `application/merge-patch+json`.
- **Error sets differ by route.** `put` and `patch` use the set with 404 and 422. Get-by-id and `delete` use only 401, 403 and 404, because a path-only route has no body or query to fail validation. A malformed id there surfaces as 404. `delete` returns 204 via the shared `NoContent` component.
- **Sorting:** the `sort` param is an array of 1–3 values from `createdAt`, `-createdAt`, `name` and `-name`. It uses non-exploded form style, for example `?sort=-createdAt,name`. The inline comment references `docs/reference/sorting.md`.
- **Actions:** each entity carries a server-decided `actions` object (`update`, `delete` booleans) so clients can render controls without re-implementing permission rules.
- **Formatting:** the YAML is built from a template literal and is whitespace-sensitive. It uses 4-space indentation, and the error-line constants are interpolated at column 0 because `errorResponse` supplies its own 16-space indent. Edits must preserve this.
