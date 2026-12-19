---
source: tests/support/spec-world.ts
generated_at: 2026-12-19T12:41:41.789748+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/spec-world.ts

## Purpose
Builds the "world" of database rows that spec-driven requests can name, and turns templated `openapi.yaml` paths into concrete URLs. It is shared by the fuzz suite and the write-operation contract walk, so `{id}` points at something that exists and the handler gets past its 404. It is module-agnostic: each module ships its own `tests/spec-world.ts` under its folder in `src/modules/`, which is discovered from disk. Removing a module also removes its seeder, and the sweeps keep running on the remaining modules.

## Key elements
- `OBJECT_ID`: a valid ObjectId that no row holds. It is the fallback for path parameters whose resource kind isn't seeded.
- `World`: `Record<string, string>` that maps each contribution's `key` (`productId`, `orderId`, ...) to the id of the row it seeded.
- `SpecWorldContribution`: the interface each module exports as `specWorld`. Its fields are:
  - `key`
  - `needs`: keys that must be seeded first.
  - `seed(owner, world)`: creates one row and returns its id.
  - `prepareForDelete(id)`: optional hook that moves the row into a state its DELETE accepts.
  - `parameters`: path-parameter names that always mean this row.
  - `pathPrefixes`: regexes for templated-path prefixes whose parameters (`{id}` included) mean this row.
  - `literals`: fixed values for vocabulary parameters.
  - `personalData`: the `personalData` export section the seeded row lands in, used by the export isolation sweep.
- `loadContributions()`: finds modules with `tests/spec-world.ts` via `modulesWith(MODULES_ROOT, ...)` and dynamically imports each one. The result is cached in a module-level promise. It throws if a file has no usable `specWorld` export (checked with the `hasContribution` guard).
- `seedWorld(owner, path?, alsoKeys?)`: seeds only the rows the path names, plus the rows named in `alsoKeys`, plus their transitive `needs`. With no `path`, it seeds every module's row. It seeds in dependency order and throws if a contribution needs a key that no module seeds.
- `prepareForDelete(path, world)`: runs the owning module's `prepareForDelete` for the row that `{id}` names. If the module ships none, it does nothing.
- `requiredHeadersOf(operation)`: returns a fresh `randomUUID()` for each required header. Today the only one is `Idempotency-Key`.
- `buildUrl(operation, world)`: substitutes every path parameter with a value from `parameterValue`.

## Relationships
- `scripts/modules-on-disk.ts`: provides `modulesWith`, which discovers the modules that ship a `tests/spec-world.ts`.
- `src/modules/*/tests/spec-world.ts` (account, addresses, cart, delivery, notes, notifications, orders, payments, products, returns, stock-alerts, users): the per-module contributions loaded dynamically as `@modules/<name>/tests/spec-world`. This file imports none of them statically.
- `src/modules/users` (`index.ts`, `model.ts`): only the `UserDocument` type is imported, for the `owner` argument of `seed`.
- `./paths` supplies `MODULES_ROOT`. `./spec-walk` supplies the `Operation` type, which has `path`, `pathParameters` and `requiredHeaders`.

## Notes
- Parameter resolution order in `parameterValue`:
  1. Built-in `LITERAL_PARAMETERS` (`locale`, `method`, `provider`, `app`).
  2. Any name containing "token" gets `'tok'`.
  3. A contribution's `literals`.
  4. The seeded row of the owning contribution.
  5. `OBJECT_ID`.
- `owningContribution` matches a contribution by parameter name first and by path prefix second. So `{orderId}` under another module's prefix still resolves to an order.
- Which contributions a world was seeded from is tracked in a module-private `WeakMap`. A hand-built `World` therefore resolves every parameter to `OBJECT_ID` or a built-in literal.
- Worlds are meant to be created per operation, because each test starts on an empty database.
- `import()` uses a computed specifier, which jest's CJS runtime resolves through `moduleNameMapper`.
- The source's header comment points to a module-removal cleanup guide, but that document is not in this repository.
