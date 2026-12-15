---
source: scenarios/locales.ts
source_sha256: 296671bc757fc13db6e726cf2f5522321db00e7905ea34d9477206175df9b796
context_sha256: cb69f85c77b1c693b67659fcd7069cfd4d8cf1704d4e24845109060d920ab8c0
generated_at: 2026-12-14T10:05:22.154227+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/locales.ts

## Purpose
Provides the dynamic locale tier's slice of the demo dataset: five languages chosen to cover every state a language and its entries can be in, plus sixteen translated entries. It also supplies the module's seed function and one demo-history step. Rows are inserted directly rather than through the repository call that normally bumps `revision`, so `revision` is stated explicitly in the fixtures.

## Key elements
- `SEED_LOCALE_TAGS` (internal): names each seeded language by role.
  - `source`: the fallback locale, from `getFallbackLocale()`.
  - `downloadable`: `es`, which exists only as rows.
  - `answerable`: `it`, which is deployed as files and registered, so its API copy can be overridden.
  - `draft`: `fr`.
  - `empty`: `ja`.
- `localeFixtures`: five `makeLocale` rows with fixed ids.
  - English is the source. It has no entries and no explicit `revision`.
  - Spanish and Italian are active, with `revision: 1`.
  - French is inactive, with `revision: 1` and entries.
  - Japanese is inactive and empty, with no explicit `revision`.
- `LOCALE_ENTRIES` (internal): `[id, locale, app, key, value]` rows, grouped by what each group demonstrates.
  - 10 Spanish frontend entries, including a five-level nested key.
  - 2 Spanish backend entries that are stored and valid but not applied, because there is no deployed `es` dictionary.
  - 2 Italian backend entries that override a deployed Italian dictionary.
  - 2 French draft entries.
- `localeEntryFixtures`: `LOCALE_ENTRIES` mapped through `makeLocaleEntry`. Each row's tag comes from `SEED_LOCALE_TAGS`, and its app from `backendApp()` or `frontendApp()`.
- `seedLocalesCollection` (internal): uses `insertIfAbsent` to insert all languages first, then all entries, and returns the combined `SeedOutcome[]`.
- `driveLocaleEntryEdit` (internal): a demo-history step. It sends a `PUT` through the `Caller` to `/locales/it/apps/<backend>/entries/<id>`, overriding the Italian "unauthorized" string. The audit trail then shows a wording edit.
- `moduleFixture`: the module's registration object, `{ seed, baseline: true, driveHistoryEdit }`.

## Relationships
- `@modules/locales/apps`: supplies `backendApp()` and `frontendApp()` for entry app values and the PUT URL.
- `@modules/locales/factories`: supplies `makeLocale` and `makeLocaleEntry`.
- `@modules/locales/repository`: supplies `localeRepository` and `localeEntryRepository`, the targets of `insertIfAbsent`.
- `@scenarios/seed` (`scenarios/seed.ts`): supplies `insertIfAbsent` and the `SeedOutcome` type.
- `@infrastructure/i18n`: supplies `getFallbackLocale()` for the source language tag.
- `scenarios/flows/client.ts`: supplies the `Caller` type used by `driveLocaleEntryEdit`.
- `./module-fixtures`: collects `moduleFixture`, and the comments say it calls `driveHistoryEdit` from there. The comments also say a shop-history flow makes its own price edit, and that `./products` registers the languages that translations are validated against. None of these are imported in this file.
- The graph also lists `src/infrastructure/i18n/catalog.ts`, `src/modules/locales/tests/unit/service.test.ts` and `tests/cross-cutting/scenario-fixtures.test.ts`. This file does not import them, and the content shows no direct interaction.

## Notes
- Seed order matters: languages go in before entries, because an entry names its language by tag. Entries landing first would publish a dictionary the manifest doesn't list.
- `moduleFixture` is picked up by `npm run regenerate` into the generated module-fixtures table, so deleting this file removes its entry. The history step is called from the fixture table rather than hardcoded in the flow, so removing the module removes the step with it.
- `baseline: true` means the `blank` scenario also seeds this module. A spec that creates its own product still needs the fallback language active.
- Entry ids are hand-written, not derived. Each group uses its own hex band (`...1xxx`, `...2xxx`, `...3xxx`).
- The `PUT` targets the entry with id `65e0200a9a7d4b2e1c0f3101`, which is the Italian backend "unauthorized" row in `LOCALE_ENTRIES`. Keep the two in sync.
