---
source: tests/support/schema.ts
source_sha256: 0ec2ff3d286ec6437322ce201a42dc08a983981dd9f4e590de74002bdcae8253
context_sha256: c77158276e22c2792f80954294140fd270db4350293afd7af38738491797ce0b
generated_at: 2026-12-14T16:05:15.979245+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/schema.ts

## Purpose
Test helpers that read a Mongoose schema's contract (required paths, indexes, defaults, enums, options, refs, subschemas) straight off the schema object, with no database. They let each module assert things that integration tests cannot see: a dropped `required`, a lost `_id: false`, a changed or renamed index, or a removed `timestamps`. These checks run as fast unit tests alongside the module.

## Key elements
- `IntrospectableSchema`: a structural interface (`path()`, `indexes()`, `paths`, `options`) that stands in for Mongoose's `Schema`. Any schema satisfies it, whatever its generic parameters.
- `pathNames(schema)`: all path names, sorted, including Mongoose-added ones (`_id`, `__v`, timestamps).
- `requiredPaths(schema)`: sorted paths with `required`. Intended to be asserted as a whole set, so both additions and removals fail the test.
- `indexSpecs(schema)`: sorted `name: field+1, field-1` strings. Keeps direction and name.
- `indexBehaviour(schema)`: a map of index name to its non-name options (unique, sparse, TTL, ...).
- `indexOptionSpecs(schema)`: sorted `name: key=value, ...` strings, with `(none)` for an index with no options. The string form avoids index names as object keys, which would trip the naming-convention lint rule.
- `pathOptions(schema, path)`: the raw options object a path was declared with (`min`, `max`, `trim`, ...), or `{}`.
- `defaultOf(schema, path)`: the declared `default`. Function defaults are called.
- `enumOf(schema, path)`: the `enumValues` of a path, or `undefined`.
- `subSchema(schema, path)`: the nested schema of an embedded array or subdocument path. It throws an `Error` listing the paths that do have one when the path has none.
- `optionsOf(schema)`: the schema's own options (`timestamps`, `_id`, `collection`, ...), cast to a record.
- `refOf(schema, path)`: the `ref` model name of a path.
- `typeOf(schema, path)`: the Mongoose type name (`String`, `ObjectId`, `Array`, `Embedded`, ...).
- `refuses(schema, path, value)`: casts the value, then runs the path's sync validator. It returns true if validation fails, for types like money that have a validator rather than `min`.

## Relationships
Imported by the unit tests in the module `tests/unit` folders listed as neighbors. These are `schema-contract.test.ts` for account, addresses, api-keys, audit-logs, cart, delivery, inventory, invoicing, locales, notes, notifications, orders, payments and products (all under `src/modules/<module>/tests/unit/`), plus `src/modules/account/tests/unit/auth-schemas.test.ts`. Each passes in its module's schema and asserts the contract using these readers.

## Notes
- The helpers take `IntrospectableSchema` rather than `Schema` on purpose. A concretely parameterised `Schema<...>` is not reliably assignable to a generically written `Schema`. `indexes()` and `options` are typed loosely for the same reason, and each reader narrows them internally (`optionsOf` has to widen `options` to a record).
- Index names that are not declared are derived as `field_direction` joined by `_`, matching what Mongoose builds. Tests therefore see the name the database will use, which is what `db:sync` and `dropIndex` need.
- Several helpers exist to avoid double casts in tests, which the project's `no-restricted-syntax` lint rule bans.
- The helpers inspect the schema declaration only. They do not create indexes or touch a database.
