---
source: src/infrastructure/config/fields.ts
generated_at: 2026-12-14T10:54:04.975725+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/fields.ts

## Purpose
Defines the field builders that configuration slices are written with (`int`, `decimal`, `flag`, `choice`, `text`, `email`, `timeZone`, `currency`, `country`, `countries`, `locale`, `locales`, `secret`, `csv`, `keyRing`, `versionedKeyRing`). Every field is read through one parser with one rule. Values are trimmed and a blank counts as unset. A value that is set but wrong is an issue, never a silent fallback. Presence rules such as length, placeholder and production-only are stored as data on the field and checked only at boot.

## Key elements
- `Field<T>`: a variable's rules. It holds a Zod `schema`, an optional `presence` rule, and a `sensitive` flag. When `sensitive` is true the value is never echoed into error messages.
- `Presence`: the boot-time "value must be there" rule. Its options are `minLength`, `placeholder`, `minBytes` (the decoded key size, with hex or base64 checking), `productionOnly`, and `skipWhen(environment)`.
- `CommonOptions`: the options every builder accepts, `required` (a `Presence`) and `sensitive`.
- `RangeOptions`: `min`, `max` and `lessThan` bounds for `int` and `decimal`.
- `TRUTHY_WORDS` / `FALSY_WORDS`: the accepted switch vocabulary (`1/true/yes/on` and `0/false/no/off`).
- `parseBooleanWord(word)`: decodes one word to `true`, `false` or `undefined`, ignoring case. It uses `Set` lookups so caller-controlled text cannot hit inherited `Object.prototype` members.
- `build` (internal): wraps a Zod rule into a `Field`. It runs `blankAsUnset` first (unless `verbatim`), applies the `default` to an unset value, and attaches `presence` and `sensitive`.
- `int`: a base-10 whole number. It refuses `5mb`, `0x10`, `1e3` and `1.5`, and has overloads that return `Field<number>` when a default is given.
- `decimal`: a whole-string decimal. It refuses `.5` and `1e-1`, with the same bounds and overloads as `int`.
- `flag`: a boolean switch built on `z.stringbool` with the shared vocabulary.
- `choice`: a closed, lower-cased set. The set may be a function, for registries that fill in after providers register.
- The remaining builders listed in the module doc sit beyond the part of the file shown here, so they aren't described.

## Relationships
- Imports `isIso4217Code` from `src/domain-primitives/money.ts`, which backs the currency field.
- Imports `canonicalLocale` and `isWellFormedLocale` from `src/infrastructure/i18n/locale-tag.ts`, which back the locale fields.
- Imports `parseVersionedKeyRing` and `VersionedKey` from `../security/versioned-secret`, which back the versioned key ring.
- Imports the `Environment` type from `src/infrastructure/config/store.ts`, which `Presence.skipWhen` uses to describe the raw environment it receives.
- Other graph neighbors, such as `src/infrastructure/config/define.ts` and `src/app/config.ts`, sit in the dependency graph around this file. The visible part of the file doesn't show how they use it, but config slices are the evident consumers of these builders.

## Notes
- `skipWhen` receives the raw environment, so it must read its selector the same way that selector's own field does.
- A `verbatim` build option skips trimming for values whose exact bytes matter.
- The builders use `.optional().transform(...)` rather than Zod's `.default()`, because `.default()` typing refuses a generic `T`.
- Presence rules are skipped outside boot and under `NODE_ENV=test`, because an unset secret is legitimate on a developer machine.
- The source points to `docs/operate/configuration.md#add-a-variable` for how to add a variable.
