---
source: tests/support/spec-world.ts
generated_at: 2026-12-15T06:41:59.551056+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/spec-world.ts

## Purpose
Builds the "world" of seeded database rows that spec-driven requests can name, and turns templated OpenAPI paths (`/orders/{id}`) into concrete URLs. It is shared by the fuzz suite and the write-operation contract walk, so that `{id}` refers to a row that exists and a handler runs past its 404. It is module-agnostic: each module contributes its own seeder through its own `tests/spec-world.ts` file, found from disk. Removing a module therefore removes its seeder, and the sweeps keep running on the remaining modules.

## Key elements
- `OBJECT_ID`: a well-formed ObjectId that nothing holds. It is the fallback for path parameters whose resource is not seeded.
- `World`: `Record<string, string>` mapping each contribution's `key` (`productId`, `orderId`, ...) to the id it seeded.
- `SpecWorldContribution`: the interface each module's `specWorld` export implements.
  - `key` and `seed(owner, world)` are required.
  - Optional fields: `needs` (keys that must be seeded first), `prepareForDelete(id)`, `parameters` (path-parameter names that always mean this row), `pathPrefixes` (regexes), `literals` (fixed values for vocabulary parameters), and `personalData` (the personal-data export section the row lands in, used by the export isolation sweep).
- `loadContributions()`: discovers modules that have a `tests/spec-world.ts` via `modulesWith(MODULES_ROOT, ...)` and dynamically imports each one. The result is cached for the run. It throws if a file has no usable `specWorld` export (an object with a `seed` function).
- `seedWorld(owner, path?, alsoKeys?)`: seeds only the rows the path names, plus any `alsoKeys` and their transitive `needs`. With no `path` it seeds every module's row. It seeds in dependency order and throws if a contribution needs a key no module seeds. It also records the contributions used in a `WeakMap` keyed by the world.
- `prepareForDelete(path, world)`: runs the contribution's `prepareForDelete` for the row `{id}` names in the path, or does nothing if the module has none.
- `requiredHeadersOf(operation)`: gives each required header a fresh `randomUUID()`. The only required header today is `Idempotency-Key`.
- `buildUrl(operation, world)`: replaces each path parameter with a value from the internal `parameterValue`.

## Relationships
- `scripts/modules-on-disk.ts`: supplies `modulesWith`, which lists the modules that ship a `tests/spec-world.ts`.
- `src/modules/<name>/tests/spec-world.ts` (account, addresses, cart, delivery, notes, notifications, orders, payments, products, returns, stock-alerts, users): each exports the `specWorld` contribution that is loaded dynamically as `@modules/<name>/tests/spec-world`.
- `src/modules/users` (`index.ts`, `model.ts`): provides the `UserDocument` type for the `owner` argument. This is a type-only import.
- `./paths` (`MODULES_ROOT`) and `./spec-walk` (the `Operation` type) are also imported.

## Notes
- Parameter resolution order in `parameterValue`:
  1. Built-in `LITERAL_PARAMETERS` (`locale`, `method`, `provider`, `app`).
  2. Any name containing "token" resolves to `'tok'`.
  3. A contribution's `literals`.
  4. The owning contribution's seeded id.
  5. `OBJECT_ID`.
  A 404 is an acceptable outcome, but a 500 is not.
- Owner matching prefers the parameter name (`parameters`) over a path prefix. `{orderId}` under another module's prefix is still an order.
- A world built by hand has no recorded contributions, so `buildUrl` falls back to `OBJECT_ID` for it.
- The dynamic `import()` uses a computed specifier. Jest's CJS runtime resolves it through `moduleNameMapper`.
- Rows are seeded fresh for each operation because every test starts on an empty database. Seeding is limited to what a path names because seeding everything is the sweeps' biggest cost.
- Rows in the same pass are seeded sequentially, so a later row can read earlier ids.
