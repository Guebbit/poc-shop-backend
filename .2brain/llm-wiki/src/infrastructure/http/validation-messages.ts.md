---
source: src/infrastructure/http/validation-messages.ts
source_sha256: fcd0ae9e2828064bef46ccd2a66c5ecad935785528c52de5dd7d7a93bb8e953b
context_sha256: a492865deb8df3e4c4376886e1b8fe7947c4c1144ce57ad655955f99b06b0388
generated_at: 2026-12-14T11:06:28.364992+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/validation-messages.ts

## Purpose
Provides localized validation messages for Zod. It installs a global Zod error map that turns every Zod issue into a translated sentence in the caller's language. Generated schemas (`@api/schemas.zod`) carry no messages, so this adds them without touching codegen. The map runs at parse time and reads the request-scoped `t`.

## Key elements
- `attributeOf(path)`: returns the human label for the field an issue is about. It walks the path from the end and uses the first string segment that matches `FIELD_NAME` and has a `validation.attributes.<segment>` label. Numeric indexes and unlabelled segments are skipped. If nothing is labelled, it returns `validation.attribute-fallback` ("This field"), so raw property names never reach users.
- `registerValidationMessages()`: calls `z.config({ customError })` so every issue is routed through `messageFor`.
- `messageFor` (internal): maps a Zod issue code to a translation key, passing `{{attribute}}` and other interpolation values.
  - `invalid_type`: `validation.required` when the input is `undefined`. Otherwise `validation.type-<word>`, with the word taken from `TYPE_WORDS` and `other` as the fallback.
  - `too_small` / `too_big`: key chosen by `sizeKey`. A string with a minimum of 1 (inclusive) gets `validation.filled` instead.
  - `invalid_format`: `validation.format-<name>` for the formats in `NAMED_FORMATS` (email, url, uuid, datetime, date, time), otherwise `validation.invalid-format`.
  - `not_multiple_of`, `unrecognized_keys`, `invalid_value`: each has its own key.
  - Any other code: generic `validation.invalid`.
- `sizeKey` (internal): picks the key by what is being sized (string, items for array/set/file, or number). It adds a `-one` suffix when the limit is 1, and `-exclusive` for exclusive number bounds.
- `TYPE_WORDS`, `NAMED_FORMATS`, `FIELD_NAME`, `NO_LABEL`: internal lookup tables and constants.

## Relationships
- Depends on `src/infrastructure/i18n` (`t`) for all translation. `src/infrastructure/i18n/context.ts` supplies the request-scoped locale that `t` reads at parse time.
- `src/app/process-boot.ts` calls `registerValidationMessages()` during boot, after the i18n mount.
- `src/infrastructure/adapters/antibot-providers/altcha.ts` and `src/infrastructure/http/ids.ts` are graph neighbors. Nothing in this file shows how they interact with it.
- `tests/unit/infrastructure/http/validation-messages.test.ts` covers this file. `tests/support/setup.ts` is also a neighbor, presumably for test setup.

## Notes
- Registration is deliberately an explicit call from boot, not an import side effect, so the ordering after the i18n mount is visible and not left to chance.
- Keys are per constraint, not per field. Field names come in through the `attribute` interpolation.
- Unnamed issue codes (union mismatches, bare `.refine()`) give the generic `validation.invalid`. This is vague but translated.
- `unrecognized_keys` passes only `keys`, not `attribute`.
- `attributeOf` accepts a dotted field split on `.`. `FIELD_NAME` rejects segments such as locale-like keys with dots.
