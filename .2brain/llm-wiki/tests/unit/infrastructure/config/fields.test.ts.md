---
source: tests/unit/infrastructure/config/fields.test.ts
source_sha256: 9040f3b4c0044d5d2024708e3446d57a92e1c41cd66b419ba0fac4a9f88110be
context_sha256: 5806320cd536cd55fa0767bc28ff91c97c10a970bca8e8a3b9fb70f21386b4d7
generated_at: 2026-12-14T16:19:01.348697+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/config/fields.test.ts

## Purpose
Unit tests for the configuration field builders in `src/infrastructure/config/fields.ts`. The suite focuses on inputs that used to fall back silently (unit suffixes, misspelt switches, out-of-set values). It checks that these are now rejected, and that blank or unset values still take the default.

## Key elements
Each `describe` block covers one builder and exercises its `.schema` (via `parse` / `safeParse`) and sometimes metadata fields:

- **`int`**: Accepts whole numbers, including zero-padded ones (`'0900'` → 900). Rejects `5mb`, `0x10`, `1e3`, `1.5` and `abc`. Enforces `min` and `max`. Blank or unset takes the default, or is `undefined` if none is given.
- **`decimal`**: Accepts `0.1` and `1`. Rejects `.5`, `1e-1`, `x`, out-of-range values and negatives. The `lessThan` option is a strict upper bound, and an author-supplied default is not re-checked against it.
- **`flag`**: Accepts `1/true/yes/on` and `0/false/no/off`, case-insensitive and trimmed. Any other word, such as `maybe`, is refused. Unset takes the default.
- **`choice`**: Trims and lower-cases input. A value outside the set fails with the message `one of smtp, log`. The set may be a function, which is re-evaluated on every parse so registries filled after import work.
- **`email`**: Trims input. A non-address throws an "email address" error, and blank is `undefined`.
- **`text` / `secret`**: `text` trims, treats blank as unset, and supports `case: 'lower'`. `secret` sets `sensitive: true` and exposes a `presence` rule (`minLength`, `placeholder`, `productionOnly`).
- **`csv`**: Splits on commas, trims, and drops blank members. Unset gives `[]` or the supplied default. Supports per-member `case`.
- **`keyRing` / `versionedKeyRing`**: Both read keys newest first. `keyRing` is marked `sensitive`. For `versionedKeyRing`, a written `v2:` prefix gives the same result as no prefix, and entries expose `.key`.
- **`timeZone`**: Canonicalises names (`europe/rome` → `Europe/Rome`). Rejects offsets, unknown zones and bare `Rome`. Blank is `undefined`, with an optional default.
- **`currency`**: Upper-cases the code and accepts `ved`, a current code Node does not list. Rejects `EURO`, `E1R`, `XYZ`, `HRK`, `ANG` and `€`. Blank is `undefined`, with an optional default.
- **`country` / `countries`**: Two-letter codes, upper-cased and trimmed. Rejects `Italy`, `I1`, `ITA` and `I`. `countries` is a list whose unset value is `[]`, and it fails if any member is invalid.
- **`locale` / `locales`**: Canonicalises BCP 47 tags (`pt-br` → `pt-BR`, `ZH-hant-tw` → `zh-Hant-TW`). Rejects `en-a`, `en_US` and `e`. `locales` is a list whose unset value is `[]`, and it fails if any member is malformed.

## Relationships
Imports every builder it tests from `@infrastructure/config/fields`, which resolves to `src/infrastructure/config/fields.ts`. That module is the only dependency, and the tests call its builders directly with no mocks.

## Notes
- Several builders (`email`, `text`, `timeZone`, `currency`, `country`, `locale`) read a blank value as `undefined` rather than as an error.
- Behavior around `currency` depends on a code list that the tests treat as separate from Node's built-in one, since `ved` is accepted. Retired codes such as `HRK` and `ANG` are refused.
