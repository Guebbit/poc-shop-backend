---
source: tests/unit/scripts/db/host-scripts.test.ts
source_sha256: 32d2b2f8ead391e016bff2c0943c11e951dcd56f11f0ce05263f61f8d638b2af
context_sha256: 04f5b8e954a5de6773d35a89d872fce9389cf0ebf028260f26e1a28d174ef2dc
generated_at: 2026-12-14T16:42:20.261363+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/db/host-scripts.test.ts

## Purpose
Unit tests for the database URI resolver that backs `npm run host -- <script>`. The wrapper blanks `NODE_DB_URI` and redirects only the hostname, so the resolver must treat an empty URI as unset and fall back to the `NODE_MONGODB_*` fragments from `.env`. These tests pin that fall-through behavior.

## Key elements
- `MONGO_VARS`: the four env vars that name the Mongo host (`NODE_DB_URI`, `NODE_MONGODB_HOST`, `NODE_MONGODB_PORT`, `NODE_MONGODB_NAME`).
- `beforeEach`: unsets all of `MONGO_VARS` via `setEnvironment`, so ambient values never decide a case.
- Test cases in `describe('database URI resolution')`:
  - An explicit `NODE_DB_URI` wins over the fragments.
  - An **empty** `NODE_DB_URI` falls through to host, port and name, giving `mongodb://localhost:27017/renamed-db`.
  - A renamed database (`my-actual-data`) is honoured, and the URI does not contain `boilerplate-node-backend`.
  - With nothing configured, the result is `mongodb://127.0.0.1:27017/boilerplate-node-backend`.

## Relationships
- `src/infrastructure/runtime/database.ts`: provides `getDatabaseUri`, the function under test.
- `tests/support/environment.ts`: provides `setEnvironment`, used to set and unset env vars per case. It is imported as `@tests/environment`.

## Notes
- The empty-URI test exists on purpose. Changing the resolver's check to `!== undefined` would break the `:host` flow, because an empty string is the intended "unset" signal.
- The "renamed database" test guards against a hardcoded URI seeding the wrong database (`boilerplate-node-backend`) while the developer's real one is left untouched.
- In the fall-through tests, `setEnvironment` is called once per variable rather than with one combined object.
