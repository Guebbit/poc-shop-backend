---
source: tests/unit/infrastructure/http/validation-messages.test.ts
source_sha256: 795a351f7d0e6002a6ea603dcc0cfbb6e4657b0acb1bc5b071ca7d518a9ac54b
context_sha256: cbe4ca8f0b7ccda91dd85532d0e0554bf5106d9b45c708a13c6330d142cad91f
generated_at: 2026-12-14T16:26:05.235113+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/validation-messages.test.ts

## Purpose
Unit tests for `src/infrastructure/http/validation-messages.ts`, which installs a global Zod error map. The tests parse real Zod schemas instead of calling the mapper directly, because parsing is the only path a request takes through the map. Each branch is asserted against the shipped English copy, rendered with the field's label. This guards against a message silently falling back to Zod's own English, which looks like a valid message and not like a bug.

## Key elements
- `dictionary` / `copy`: the English locale dictionary read via `readLocaleDictionary('en')`, and its `validation` section. Expectations take their text from here and never retype sentences.
- `render(key, values)`: builds the expected sentence with `translator('en')('validation.<key>', values)`, the same `t` the map uses.
- `messageOf` / `messagesOf`: assert that `safeParse` fails, then return the first issue's message or all issue messages.
- `field(name, schema)`: wraps a schema in a one-field object so the field label is part of what each test asserts.
- `beforeAll`: calls `registerValidationMessages()` once.
- Test groups:
  - **Missing versus wrongly typed:** `required`, the `type-*` keys (string, number, integer, boolean, array, object, other), and null not being reported as "required".
  - **Field label resolution:** the innermost labelled path segment wins and array indexes are skipped. An unlabelled segment falls back to the labelled one above it. If nothing on the path is labelled, the `attribute-fallback` phrase is used. Locale is switched with `runWithLocale('it', ...)`.
  - **Size constraints:** the unit depends on the type (characters, value or items, with sets counted as items). A one-character or one-item minimum or ceiling gets its own sentence (`filled`, `*-one`). Exclusive bounds (`gt`/`lt`) have their own keys.
  - **Formats:** `format-email`, `-url`, `-uuid`, `-datetime`, `-date` and `-time`. A bare regex gets `invalid-format`.
  - **Other constraints:** `not-multiple-of` (names the divisor), `unrecognized-keys` (comma-joined), and enum `invalid-value`, which lists the accepted values.
  - **No fall-through to Zod English:** a message-less `.refine()` gives `invalid`. A failed union must not contain "Invalid input". Every issue of a multi-error parse is translated.

## Relationships
- `src/infrastructure/http/validation-messages.ts`: the module under test. `registerValidationMessages` is its only export used here.
- `src/infrastructure/i18n` (`index.ts`, which re-exports from `catalog.ts` and `context.ts`): this file imports `readLocaleDictionary`, `translator` and `runWithLocale` from the index.
  - `readLocaleDictionary` and `translator` produce the expected strings.
  - `runWithLocale` sets the request locale for the Italian test.
  - The exact split between `catalog.ts` and `context.ts` is not visible in this file.

## Notes
- Field labels such as `text`, `title`, `pageSize`, `page`, `sort`, `body` and `status` come from `validation.attributes` in the locale dictionary. `unlabelledField` is deliberately absent from it to exercise the fallback.
- The test file does not enumerate the dictionary keys. A missing translation key would show up as a mismatch with `render(...)`.
- The Italian test only checks the `required` sentence.
