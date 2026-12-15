---
source: scripts/scaffold/templates-documentation-tests.ts
source_sha256: 0ceabc995faa38e3c765b793f5ef3f8d6409d940796330768976234dd973ad46
context_sha256: 51ceba97045732b8eaea0b0ccc72d9443f080e732369f411456ccb07d64f1f23
generated_at: 2026-12-14T10:31:45.446953+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/templates-documentation-tests.ts

## Purpose
Holds the text templates the module scaffolder uses to generate a new module's documentation page and its smoke tests. Each export is a pure function that takes the module's names (and sometimes the scaffold options) and returns the file contents as a string. It follows the same conventions as the runtime templates: plain template literals, with no backticks in generated comments.

## Key elements
- `documentationPage(names, options)`: returns the Markdown page for `docs/modules`. It includes:
  - front matter, the summary from the options, and an "At a glance" tip with TODOs;
  - `module-graph` and `permissions` marker comments for `regenerate` to fill;
  - a "The story" TODO section;
  - a Mermaid pipeline diagram, which mentions an audit row only when `options.audit` is set;
  - "Read next" links.
- `routesTest(names)`: unit test of the route table. It asserts the exact list and order of endpoints (`GET /`, `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id`, `DELETE /:id`). It also asserts that every route has an identity guard and `requirePermissionGuard`, and that the list route uses `privateNoCache` and never `setCache*`. It mocks the cache and rate-limit middlewares via `@tests/routes`.
- `factoriesTest(names)`: tests the `make<Entity>` fixture builder. A default name is set, `notes` is absent by default, and overrides win.
- `domainTest(names)`: tests that `<entityCamel>ActionsFor` echoes the `update`/`delete` permit keys it is given, across all four combinations.
- `serviceTest(names)`: integration test of the service against a real database (`setupTestDb`). It covers:
  - create trims the name and returns `actions`;
  - search lists rows with their actions;
  - `getById` for a caller without keys returns all-false actions;
  - update merges (an omitted field stays, `null` clears);
  - a missing id gives 404 for update and remove, and `null` for read;
  - remove deletes the record.
- `contractTest(names)`: HTTP contract test for `names.basePath`, judged against `openapi.yaml`. It uses `api`, `authenticateAs` and a `createViaApi` helper, and starts with a POST case expecting 201 with a `Location` header and `actions`. The generated test deliberately omits bare 401/403 cases, leaving them to the shared authorization sweep. The rest of this template is not shown here.

## Relationships
- `names.ts`: supplies the `ModuleNames` type. The templates use `kebab`, `entity`, `entityCamel` and `basePath` for paths, identifiers and routes.
- `options.ts`: supplies the `ScaffoldOptions` type. Only `documentationPage` uses it, for `summary` and `audit`.
- `plan.ts`: not imported here. It is presumably where these templates are turned into files to write, but that is not visible in this file.

## Notes
- The templates are template literals that emit TypeScript and Markdown, so backticks and `${` inside the generated text are escaped (`\``, `\${`). Keep this in mind when editing.
- The generated tests assume a particular module layout: `routes`, `factories`, `domain` and `services` under `@modules/<kebab>/`, and the `@tests/*` helpers.
- The generated tests assume the entity has a `name` field and an optional `notes` field.
- The docs page leaves TODO placeholders that the module author must fill in by hand.
