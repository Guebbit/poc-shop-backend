---
source: src/infrastructure/config/define.ts
source_sha256: 92693308a1ed119c0ea2427aa1909bc29d96e033f3790b39acd1c57df09bf8a9
context_sha256: 069a5361cee92e3bd17cfd89809d5170dec58c0066aa2ae76e31e62d1a79d8ac
generated_at: 2026-12-14T10:53:38.730278+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/define.ts

## Purpose
Defines `defineConfig`, which turns one owner's slice of the environment (a name, a shape of `Field`s keyed by variable name, and an optional cross-field check) into a typed, memoised accessor. It implements the "read the environment in one layer, validate against a schema, everything else reads the typed result" standard. It also provides the boot gate (`assertConfigIn`) that validates all slices at once and reports every mistake, not just the first.

## Key elements
- `defineConfig(definition)`: returns a `ConfigAccessor`. Calling it parses the store's current environment on first use and memoises the result by `environmentVersion()`. It throws `ConfigError` on invalid values (refusals are never cached). The accessor also carries `.slice` (the type-erased `ConfigSlice`) and `.readIn(environment)`, which parses a given environment without throwing or memoising and returns `undefined` on a misfit.
- `ConfigDefinition`: `{ name, shape, check?(config, environment) }`. `check` returns a list of cross-field problem strings.
- `Shape` / `Parsed<TShape>`: the field map type and the typed result keyed by variable name.
- `ConfigSlice`: type-erased view with `name`, `fields` (`FieldInfo[]`: name, presence rule, sensitive flag) and `inspect(environment)`, which returns `SliceProblems` (`invalid`, `presence`, `checks`).
- `ConfigError`: the error thrown for unreadable values and by the boot gate.
- `isRelaxedIn(environment)`: true only when `NODE_ENV` is exactly `development` or `test`.
- `assertConfigIn(slices, environment)`: collects problems across all slices, de-duplicated by message across slices, and throws one `ConfigError` listing them. The rest of its body is not visible in the excerpt.
- Internal helpers:
  - `parseField` and `parseShape` run each field's schema.
  - `presenceBroken` checks presence rules member by member for comma-separated values (rings).
  - `decodedBytes` measures hex or base64 key size.
  - `presenceProblems` applies presence rules.
  - `configProblems` merges the slices' problems.

## Relationships
- `./fields`: supplies the `Field` and `Presence` types. Each field carries a `schema` (zod-style `safeParse`), `sensitive`, and optional `presence`.
- `./store`: supplies `currentEnvironment`, `environmentVersion` and the `Environment` type. The version drives memo invalidation.
- Per-area config modules (`src/app/config.ts`, `src/infrastructure/http/config.ts`, `src/infrastructure/persistence/config.ts`, `src/infrastructure/i18n/config.ts`, `src/infrastructure/observability/config.ts`, `src/infrastructure/adapters/config.ts`, `scenarios/config.ts`) are in the graph as neighbours and are the natural consumers that declare slices with `defineConfig`. The visible code does not show their contents.
- The defences docs (`email.md`, `infrastructure.md`, `runtime.md`) are neighbours in the graph. The visible code does not show how they relate to it.

## Notes
- Sensitive fields never have their values echoed in error messages. Non-sensitive values are echoed truncated to 60 characters.
- Under `NODE_ENV=test`, `inspect` reports only shape problems. Presence and cross-field checks are skipped.
- Presence rules support `minLength`, `placeholder`, `minBytes`, `productionOnly` and `skipWhen`. `productionOnly` rules are skipped when `isRelaxedIn` is true.
- Key size is checked against the decoded byte length. Hex is tried before base64, and the alphabet is checked first because `Buffer.from(..., 'base64')` silently skips bad characters. A `vN:` version prefix on a ring entry is stripped first.
- Blank members in comma-separated values are ignored, so a trailing comma is not an error.
- Cross-slice checks should read another slice through its `readIn`, so each variable has a single parser.
- A variable declared by two slices is reported once at boot.
