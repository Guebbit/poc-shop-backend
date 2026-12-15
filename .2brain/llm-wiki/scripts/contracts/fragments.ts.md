---
source: scripts/contracts/fragments.ts
source_sha256: ec2dd79d7a14995b66addc89f710c7d208f0079fb7cdeef959ae8575bc213649
context_sha256: ec867f3c097598ac6a418c1582104f7e71f75ccaac6022001d28911da958192d
generated_at: 2026-12-14T10:16:16.742384+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/fragments.ts

## Purpose
The single place where build steps read a module's contract fragments from disk. Instead of each step declaring its own throwaway type for the few keys it uses, they share typed readers for the five fragment kinds: `openapi.yaml`, `authorization.yaml`, `authorization-roles.yaml`, `frontend-links.yaml` and `cookies.yaml`. Readers take a file path (and, for one, a modules root) and never use a cache, so tests can feed scratch trees.

## Key elements
- `DeclaredTag`, `DeclaredSection`, `OpenApiFragment`: loose, all-optional types for an OpenAPI fragment. They cover `tags`, `paths` (reduced to each operation's `tags` and `x-cache`), `components.schemas`, `x-error-codes` and `x-personal-data`.
- `TAG_FAMILY_OF_TIER`: maps a module tier (`core`, `shop`) to the API-docs family (`Core`, `Shop`) used when a tag names no `x-family`. The scaffolder also writes it into a new module's own tags.
- `readOpenApiFragment(file)`: parses a YAML file with no validation. An empty file gives `{}`.
- `readModuleFragment(modulesRoot, module)`: reads `<modulesRoot>/<module>/openapi.yaml`.
- `AuthorizationRule`, `AuthorizationSet`, `AuthorizationFragment`: unvalidated shapes for `authorization.yaml` (`actions`, `rules`, `sets`).
- `readAuthorizationFragment(file)`: returns empty `actions`, `rules` and `sets` if the file is missing, and defaults any key it does not declare.
- `AuthorizationRolesFragment` and `readAuthorizationRolesFragment(file)`: validate `authorization-roles.yaml` with a strict zod schema. The schema has `roles` (each with an `after` key), `grants` and `describe`. The reader returns `{ data, document }`.
- `FrontendLinksFragment` and `readFrontendLinksFragment(file)`: validate `frontend-links.yaml` (`links`, `staffPages`, `staticPages`) with a strict schema. The reader returns `{ data, document }`.
- `CookiesFragment` and `readCookiesFragment(file)`: validate `cookies.yaml` against `cookiesFragmentSchema`, imported from the shared rules. The reader returns `{ data, document }`.

## Relationships
- Imports `cookiesFragmentSchema` from `src/infrastructure/config/shared-rules/cookies.ts`, so the cookies fragment shape is defined there, not here.
- The bundle and assembly steps in `scripts/contracts/` (`asyncapi-section-fragments.ts`, `authorization-assembly.ts`, `authorization-roles-assembly.ts`, `cookies-assembly.ts`, `frontend-links-assembly.ts`, `openapi-bundle.ts`, `openapi-extensions.ts`, `personal-data-assembly.ts`, `root-assembly.ts`) are its graph neighbors and read fragments through these functions. The three document-returning readers feed the roles, links and cookies bundles, which move YAML nodes into the root file.
- `scripts/scaffold/apply.ts` and `scripts/scaffold/templates-contract.ts` relate to `TAG_FAMILY_OF_TIER`: the scaffolder writes it into a new module's tags.
- `tests/cross-cutting/cache-policy-declared.test.ts` is plausibly the consumer of the `x-cache` field kept on `OpenApiFragment` operations.

## Notes
- The three validating readers (roles, links, cookies) throw an `Error` that starts with `[authorization-roles]`, `[frontend-links]` or `[cookies]` followed by the file path. They report the first YAML parse error, or a zod `prettifyError` of the shape error.
- Those three call `readFileSync` directly, so a missing file throws. Only `readAuthorizationFragment` tolerates a missing file.
- The OpenAPI and authorization readers use only `as` casts and do not validate.
- `describe:` in `authorization-roles.yaml` accepts only `title` and `description`. The comment says this stops a module from handing out a set through the door meant for titles.
