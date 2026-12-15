---
source: tests/unit/infrastructure/config/cookies-schema.test.ts
source_sha256: b08163823f455570ad1ea7eadbf4e7a7ac65b152d9da3cebdda518ac6d4347f9
context_sha256: 9a859797e6d63bacd2e5ab8cf3f0b42552c7ce73e4f7c1f68c662a587d572614
generated_at: 2026-12-14T16:18:43.330213+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/config/cookies-schema.test.ts

## Purpose
Unit tests for the Zod schemas that validate the cookie inventory in `shared/rules/cookies.generated.yaml`. They check that the schemas reject malformed inventories and that the committed YAML file satisfies the schema. Per the header comment, cookie names and lifetimes are pinned where the cookies are set, not here.

## Key elements
- `row`: a single valid cookie row (`__Host-thing`, setter `backend`, kind `cookie`, necessity `necessary`, `secret: false`). Tests spread it and break one field at a time.
- `documentOf(cookies)`: wraps rows by id into a `{ cookies }` document.
- **`shared/rules/cookies.generated.yaml` suite**: reads the committed file, parses it with `yaml`, and asserts `cookiesSchema.safeParse` succeeds.
- **`cookies schema` suite** (`cookiesSchema`):
  - Accepts a row with a constant `maxAgeMs`.
  - Accepts a row with a words-based `lifetime` (e.g. `'challenge'`).
  - Refuses, via `it.each`:
    - an empty inventory;
    - a non-camelCase id;
    - an unknown field (`httpOnly`);
    - an unknown setter (`cdn`);
    - `maxAgeMs: 0`;
    - both `maxAgeMs` and `lifetime` on one row;
    - the same `name` used by two rows.
- **`cookies fragment schema` suite** (`cookiesFragmentSchema`):
  - Accepts a module's rows, including an empty `cookies` map. It does not apply the whole-inventory rules.
  - Refuses a non-camelCase id, an unknown field, and an extra key beside `cookies`.

## Relationships
- Imports `cookiesSchema` and `cookiesFragmentSchema` from `src/infrastructure/config/shared-rules/cookies.ts`. This is the code under test.
- Imports `REPO_ROOT` from `tests/support/paths.ts` (via the `@tests/paths` alias). It joins that root with a relative path to locate the committed YAML file.

## Notes
- The full schema rejects an empty inventory and duplicate names. The fragment schema permits an empty map, so these are inventory-level rules only.
- The committed-file test reads the real YAML from disk, so a stale or hand-edited generated file will fail this suite.
- `describe`, `it` and `expect` are used without imports, so they come from the test runner's globals.
