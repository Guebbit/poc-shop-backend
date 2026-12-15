---
source: src/infrastructure/config/fields.ts
source_sha256: d8d2c75bc02e44835164f611cde717eebb1d348174252a3709e794e847b49955
context_sha256: efd8ca7929c27f1678f4c0876e584d02a446e1096de5d45b76ed777c6f37895e
generated_at: 2026-12-15T06:04:04.381091+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/fields.ts

## Purpose
Defines the field builders used to write a configuration slice: `int`, `decimal`, `flag`, `choice`, `text`, `email`, `timeZone`, `currency`, `country`, `countries`, `locale`, `locales`, `secret`, `csv`, `keyRing` and `versionedKeyRing`. Every builder reads a raw environment string through one parser. The value is trimmed and a blank counts as unset. A value that is set but wrong is reported as an issue, never replaced by a silent fallback. Presence rules (length, placeholder, production-only) are kept as data on the field and checked at boot, not on every read.

## Key elements
- `TRUTHY_WORDS` / `FALSY_WORDS`: the accepted words for on (`1`, `true`, `yes`, `on`) and off (`0`, `false`, `no`, `off`), in either case.
- `parseBooleanWord(word)`: decodes one word to `true`, `false` or `undefined`. It uses `Set` lookups, so caller-controlled text can't resolve to an inherited `Object.prototype` member.
- `Presence`: a boot-time rule with these fields:
  - `minLength`: shortest acceptable value.
  - `placeholder`: the `.env-example` value the setting must not still equal.
  - `minBytes`: minimum decoded size of a generated key. Members must be hex or base64.
  - `productionOnly`: check only outside development and test.
  - `skipWhen(environment)`: skip the rule when this returns `true`.
- `Field<T>`: the result of every builder, with three properties:
  - `schema`: a Zod type that parses the raw string, or `undefined` when unset.
  - `presence?`: the optional boot-time rule.
  - `sensitive`: `true` means the value is never echoed into an error message.
- `CommonOptions`: `required` (a `Presence`) and `sensitive`.
- `RangeOptions`: `min`, `max` and `lessThan`, shared by `int` and `decimal`.
- `build` (internal): wraps a Zod rule so that blank is unset, `default` fills an unset value, and `verbatim` skips the trim step. It uses `z.preprocess`.
- `int`: whole-string base-10 integers only. `5mb`, `0x10`, `1e3` and `1.5` are refused. Parsing uses radix 10, so `0900` is 900.
- `decimal`: whole-string decimals only. `.5` and `1e-1` are refused.
- `flag`: a boolean built with `z.stringbool` over the truthy and falsy words, case-insensitive.
- `choice(allowed, options)`: a closed set, trimmed and lower-cased. `allowed` may be a function, for registries whose names are known only after providers register.
- The other builders (`text`, `email`, `timeZone`, `currency`, `country`, `locale`, `secret`, `csv`, `keyRing` and the rest) are listed in the module doc. Their code is not shown in the excerpt this page was written from.

Builders with a default are typed `Field<T>`. Without a default they are `Field<T | undefined>`.

## Relationships
- Imports `isIso4217Code` from `src/domain-primitives/money.ts` to validate currency codes.
- Imports `canonicalLocale` and `isWellFormedLocale` from `src/infrastructure/i18n/locale-tag.ts` for the locale builders.
- Imports the `Environment` type from `src/infrastructure/config/store.ts`, used by the `skipWhen` option of `Presence`.
- Other config modules in the neighbor list (`src/infrastructure/config/define.ts`, `src/app/config.ts`, `src/infrastructure/http/config.ts`, `src/infrastructure/adapters/config.ts`, `src/infrastructure/i18n/config.ts`, `scenarios/config.ts`) are the likely consumers of these builders. Their code is not shown here.

## Notes
- Presence rules are not parse rules. An unset secret is valid on a developer machine, so presence is checked at boot only, and outside `NODE_ENV=test`.
- `parseBooleanWord` is exported so that other callers can reuse the same vocabulary for env vars, query strings and form fields.
- `minBytes` is for keys the operator generates. Leave it off for third-party-issued secrets such as a provider's `whsec_` signing secret.
- `skipWhen` receives the raw environment, so it must read the selector variable the same way that variable's own field does.
- Further guidance is in `docs/operate/configuration.md#add-a-variable`.
