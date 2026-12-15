---
source: tests/support/spec-world.ts
generated_at: 2026-12-14T16:07:20.872867+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/spec-world.ts

## Purpose
Builds the "world" of seeded database rows that spec-driven requests can name, and turns templated OpenAPI paths (e.g. `/orders/{id}`) into concrete URLs. It is shared by the fuzz suite and the write-operation contract walk, so that `{id}` refers to a row that exists and handlers get past their 404. It is module-agnostic: each module contributes its own seeder, found on disk, so removing a module removes its seeder and the sweeps keep running on the remaining modules.

## Key elements
- `OBJECT_ID`: a well-formed ObjectId that nothing holds. It is the fallback for path parameters whose resource kind isn't seeded.
- `World`: `Record<string, string>` mapping each contribution's `key` (`productId`, `orderId`, ...) to the id of the row it seeded.
- `SpecWorldContribution`: the interface each module's `src/modules/<name>/tests/spec-world.ts` exports as `specWorld`. Fields:
  - `key`: the `World` key the seeded id is stored under.
  - `seed(owner, world)`: creates one row and returns its id.
  - `needs`: keys that must be seeded first.
  - `prepareForDelete`: optional hook that puts the row in a state its DELETE accepts.
  - `parameters`: path-parameter names that always mean this row.
  - `pathPrefixes`: path-prefix regexes whose parameters (including `{id}`) mean this row.
  - `literals`: fixed values for vocabulary-type parameters.
  - `personalData`: the personal-data export section the row lands in, used by the export isolation sweep.
- `loadContributions()`: discovers modules that have `tests/spec-world.ts`, using `modulesWith(MODULES_ROOT, ...)`. It dynamically imports each one and caches the promise for the whole run. It throws if a file has no usable `specWorld` export, which is checked by the `hasContribution` type guard.
- `seedWorld(owner, path?, alsoKeys?)`: seeds only the rows the path names, plus `alsoKeys` and their transitive `needs`. With no path it seeds every module's row. Seeding is dependency-ordered in rounds, and it throws if a `needs` key has no seeder. The contributions used are recorded in a `WeakMap` keyed by the returned world.
- `prepareForDelete(path, world)`: finds the contribution that owns `{id}` for the path and runs its `prepareForDelete`. It does nothing if the module ships no such hook.
- `requiredHeadersOf(operation)`: returns a fresh `randomUUID()` for each required header. Today that header is `Idempotency-Key`.
- `buildUrl(operation, world)`: substitutes every path parameter, using the private `parameterValue` for each one.

## Relationships
- `scripts/modules-on-disk.ts`: supplies `modulesWith`, which finds the modules that ship a `tests/spec-world.ts`.
- `src/modules/*/tests/spec-world.ts` (account, addresses, cart, delivery, notes, notifications, orders, payments, products, returns, stock-alerts, users): each exports a `specWorld` contribution that is loaded through `import('@modules/<name>/tests/spec-world')`.
- `src/modules/users` (`index.ts`, `model.ts`): `UserDocument` is imported as a type only, for the `owner` argument of `seed`.
- `./paths` provides `MODULES_ROOT`, and `./spec-walk` provides the `Operation` type. Both are used here.

## Notes
- The first pass runs as an admin owner, and the world is created per operation because each test starts with an empty database.
- Parameter resolution order in `parameterValue`:
  1. Built-in `LITERAL_PARAMETERS` (`locale`, `method`, `provider`, `app`).
  2. Any name containing "token", which resolves to `'tok'`.
  3. A contribution's `literals`.
  4. The owning contribution's seeded id.
  5. `OBJECT_ID`, so the handler returns a 404 rather than a 500.
- Ownership resolution (`owningContribution`) prefers a match on `parameters` over a match on `pathPrefixes`. For example, `{orderId}` under another module's prefix still resolves to an order.
- A hand-built `World` that wasn't returned by `seedWorld` has no recorded contributions, so every non-literal parameter falls back to `OBJECT_ID`.
- The dynamic `import()` uses a computed specifier so that jest's CJS runtime resolves it through `moduleNameMapper`.
