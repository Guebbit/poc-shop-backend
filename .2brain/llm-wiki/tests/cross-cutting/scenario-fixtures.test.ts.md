---
source: tests/cross-cutting/scenario-fixtures.test.ts
source_sha256: d9ce0d5ad558319d521504f131ad8da2d9d15b7705a7f570b5b5fe0bbac11df0
context_sha256: 7b2dd48e708e3e7c3863a59aa6da52f6f3f2b98e9907d63af562fde003d4431f
generated_at: 2026-12-14T15:28:56.239121+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/scenario-fixtures.test.ts

## Purpose
A database-free test that reads the scenario fixtures from `@scenarios/locales` directly and checks two claims about locale data that no other guard covers. Its module docblock lists the claims already enforced elsewhere (seeding, response-shape parsing, key uniqueness, credentials, fallback-locale rows, unmounted module names) and states that this file deliberately holds none of them.

## Key elements
- **`gives every seeded locale entry a language the dataset also registers`**: builds a set of tags from `localeFixtures` and reports any `localeEntryFixtures` entry whose `locale` is not registered, formatted as `locale: key`. Expects an empty list.
- **`never lets one locale entry key prefix another in the same tree`**: groups entry keys by `locale/app` (a missing `app` becomes an empty string), then flags any key that is followed by a dot-extended key, such as `products.list` alongside `products.list.title`. Expects an empty list.

## Relationships
- Imports `localeEntryFixtures` and `localeFixtures` from `scenarios/locales.ts` (via the `@scenarios/locales` alias). These are the only data the tests read.
- The docblock names other guards for the remaining claims, which this file does not import: the `localeEntries_locale_app_key` unique index, `planTranslations`, and `moduleFixtures`/`ModuleName`.
- The prefix test mirrors how `@modules/locales/repository` builds trees: one tree per `(locale, app)`.

## Notes
- **Why the orphan check is needed:** entries reference their language by tag rather than an `...Id` key, so the build's dangling-reference sweep cannot catch them. An orphan entry would render as a dictionary the manifest never lists.
- **Why the prefix check is needed:** a key that prefixes another cannot be expressed as one tree, and `GET /locales/:locale/messages` throws for a language holding such a pair. The unique index does not catch this, because the keys are not duplicates.
- Two different apps may each hold a key that the other prefixes, because grouping is per `(locale, app)`.
- Convention: do not add tests that count fixtures (for example "exactly one soft-deleted product"). Such assertions record a past choice, not a rule, and fail on legitimate edits.
- `it` and `expect` are used without imports, so they come from global test setup.
