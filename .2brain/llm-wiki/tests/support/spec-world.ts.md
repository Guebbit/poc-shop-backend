---
source: tests/support/spec-world.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:41:59.551056+00:00
=======
generated_at: 2026-12-19T06:33:05.697754+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/support/spec-world.ts

## Purpose
<<<<<<< HEAD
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
=======
Gives spec-driven tests (the fuzz suite and the write-operation contract walk) real rows to point at. A templated path from `openapi.yaml` needs `{id}` to name something that exists, so the handler runs past its 404. The file is module-agnostic. Each module that owns a row ships its own `src/modules/<name>/tests/spec-world.ts`, which this file discovers on disk. If a module is removed, its seeder goes with it and the sweeps keep running on the remaining modules.

## Key elements
- `OBJECT_ID`: a well-formed ObjectId that nothing holds. It is the fallback value for a path parameter whose resource kind isn't seeded.
- `World`: a `Record<string, string>` that maps each contribution's `key` (for example `noteId`) to the id of the row it seeded.
- `SpecWorldOwner`: `{ id }`, the account a sweep runs as.
- `SpecWorldContribution`: the shape a module exports as `specWorld`.
  - `key`: the `World` key the seeded id is stored under.
  - `needs?`: keys that must be seeded first.
  - `seed(owner, world)`: creates one row and returns its id.
  - `prepareForDelete?`: puts the row in a state its DELETE accepts.
  - `parameters?`: path-parameter names that always mean this row.
  - `pathPrefixes?`: regexes for templated-path prefixes whose parameters mean this row.
  - `literals?`: fixed values for vocabulary parameters.
  - `personalData?`: the `personalData` section the seeded row lands in, for the export isolation sweep.
- `loadContributions()`: finds modules that have a `tests/spec-world.ts` file, then dynamically imports `@modules/<name>/tests/spec-world`. The result is cached in a module-level promise. It throws if a file has no valid `specWorld` export (an object with a `seed` function).
- `seedWorld(owner, path?, alsoKeys?)`: seeds only the rows a path names, plus the rows they `needs` and any `alsoKeys`. With no `path`, it seeds every module's row. It seeds in dependency order and throws if a contribution needs a key no module seeds. It returns the `World`.
- `prepareForDelete(path, world)`: runs the owning module's `prepareForDelete` for the row `{id}` names. If the module ships none, it resolves with no effect.
- `requiredHeadersOf(operation)`: returns a fresh `randomUUID()` for each required header. Today the only required header is `Idempotency-Key`.
- `buildUrl(operation, world)`: replaces each path parameter in `operation.path` with a concrete value.

## Relationships
- `scripts/modules-on-disk.ts`: `modulesWith(MODULES_ROOT, 'tests/spec-world.ts')` supplies the module names to load.
- `tests/support/paths.ts`: supplies `MODULES_ROOT`.
- `tests/support/spec-walk.ts`: supplies the `Operation` type that `requiredHeadersOf` and `buildUrl` take.
- `src/modules/account/tests/spec-world.ts`, `src/modules/notes/tests/spec-world.ts`, `src/modules/users/tests/spec-world.ts`: the contributions that `loadContributions` discovers and imports.
- Tests and helpers that import from this file are the fuzz tests, the contract tests, the cross-cutting export-isolation test, the malformed-ID and method-not-allowed tests, and `tests/support/list-sweep.ts`. The file doesn't show which exports each one uses.

## Notes
- Each operation gets fresh rows, because every test starts on an empty database.
- `seededFrom`, a `WeakMap<World, SpecWorldContribution[]>`, records which contributions built a world, so `buildUrl` can resolve parameters. A hand-built `World` has no entry and names no module's rows, so every non-literal parameter resolves to `OBJECT_ID`.
- `parameterValue` resolves a parameter in this order:
  1. The built-in `LITERAL_PARAMETERS`: `locale`, `method`, `provider`, and `app`.
  2. Any name containing "token" (case-insensitive), which gets `'tok'`.
  3. A contribution's `literals`.
  4. The seeded row of the owning contribution.
  5. `OBJECT_ID`.
- `owningContribution` matches a parameter by `parameters` name before it tries `pathPrefixes`. So `{orderId}` under another module's prefix still resolves to an order.
- The dynamic `import()` uses a computed specifier, which jest's CJS runtime resolves through `moduleNameMapper`.
- A 404 is an acceptable outcome for an unseeded parameter. A 500 is not.
>>>>>>> core
