---
source: src/infrastructure/config/define.ts
source_sha256: 92693308a1ed119c0ea2427aa1909bc29d96e033f3790b39acd1c57df09bf8a9
context_sha256: 08ec2cf2c07c7683b55f7b855bb443a35eea7bc8b19365735ad242f23c9fea2a
generated_at: 2026-12-19T10:58:34.618871+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/define.ts

## Purpose
Defines the unit of environment configuration: a "slice" owned by one module, made of a name, a shape of `Field`s keyed by environment variable name, and an optional cross-field check. `defineConfig` turns a slice into a typed, memoised accessor. The environment is read and validated in this one layer, and every other module reads the typed result. A boot gate (`assertConfigIn`) validates all slices together and reports every problem at once instead of stopping at the first.

## Key elements
- `defineConfig(definition)` takes `{ name, shape, check? }` and returns a `ConfigAccessor`. Calling the accessor returns the frozen, parsed values.
  - It parses on first use and memoises the result against `environmentVersion()` from the store.
  - A refused value throws `ConfigError` on every read until it is fixed, because refusals are never cached.
  - The accessor also carries `.slice` (the type-erased `ConfigSlice`) and `.readIn(environment)`.
  - `.readIn` parses a given environment and returns `undefined` on a misfit. It never throws and never memoises. Cross-slice checks use it so each variable keeps one parser.
- `ConfigSlice` is the type-erased view shared by slice lists and the boot gate. It has `name`, `fields` (a list of `FieldInfo`) and `inspect(environment)`, which returns `SliceProblems`.
- `SliceProblems` groups problems into `invalid`, `presence` and `checks`.
- `Shape`, `Parsed<TShape>`, `FieldInfo` and `ConfigDefinition` are the supporting types.
- `ConfigError` is the error class thrown for unreadable values and by the boot gate.
- `isRelaxedIn(environment)` returns true only when `NODE_ENV` is exactly `development` or `test`.
- `assertConfigIn(slices, environment)` is the boot gate. It collects problems across all slices, de-duplicates them with a `Set`, and throws a `ConfigError` if there are any. The rest of its body is not shown here.
- Internal helpers:
  - `parseField` and `parseShape` validate values with each field's `schema.safeParse`.
  - `presenceBroken` and `presenceProblems` apply presence rules.
  - `decodedBytes` measures key length.
  - `configProblems` aggregates problems across slices.

## Relationships
- `src/infrastructure/config/fields.ts` supplies the `Field` and `Presence` types. A field provides its `schema`, `sensitive` flag and optional `presence` rule.
- `src/infrastructure/config/store.ts` supplies `currentEnvironment()`, `environmentVersion()` and the `Environment` type. The version drives cache invalidation.
- The other neighbours appear to be the owners that declare slices with `defineConfig`. Their contents are not visible in this file:
  - `src/app/config.ts`
  - `src/kernel/config.ts`
  - `scenarios/config.ts`
  - `src/infrastructure/adapters/config.ts`
  - `src/infrastructure/adapters/mail-transports.ts`
  - `src/infrastructure/adapters/antibot-providers/index.ts`
  - `src/infrastructure/http/config.ts`
  - `src/infrastructure/i18n/config.ts`
  - `src/infrastructure/observability/config.ts`
  - `src/infrastructure/observability/analytics/index.ts`
  - `src/infrastructure/persistence/config.ts`
  - `src/infrastructure/runtime/config.ts`
  - `src/infrastructure/security/config.ts`

## Notes
- **Test mode:** when `NODE_ENV=test`, `inspect` reports only shape problems (`invalid`). Presence and cross-field checks are skipped.
- **Presence rules:** a rule has `minLength`, `placeholder`, optional `minBytes`, optional `productionOnly` and optional `skipWhen`.
  - `productionOnly` rules are skipped in relaxed environments (`development` or `test`).
  - Comma-separated values are checked member by member, so a placeholder or short key anywhere in a ring fails. Blank members are dropped.
- **Key size:** `minBytes` is checked by `decodedBytes`.
  - It strips a `vN:` version prefix.
  - It tries hex before base64, because hex strings are also valid base64 and would be overcounted.
  - It checks the alphabet before decoding, because `Buffer.from(..., 'base64')` silently skips bad characters.
  - A value that is neither hex nor base64 counts as 0 bytes.
- **Secrets:** error messages never include the value of a `sensitive` field. Other values are echoed truncated to 60 characters.
- **De-duplication:** a variable declared by several slices is reported once.
- **Check gating:** `check` only runs when the shape parsed cleanly.
