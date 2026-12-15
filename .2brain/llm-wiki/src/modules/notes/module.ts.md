---
source: src/modules/notes/module.ts
source_sha256: 490172917c4a1abc1d6f9402735cfd58bc2b764ca707e2471df573c321c333f5
context_sha256: 6ddefe51e9e2fc79c7433915f19881affa8b8ebb54361337929a98ae6142f715
generated_at: 2026-12-14T13:00:20.696935+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/module.ts

## Purpose
Declares the `notes` module's manifest: the single default export that tells the application everything this module contributes (routes, config, rate limits, webhook events, sitemap, image writeback, translations, personal data, locales). Notes are small owned items with a draft, published, archived life. The module is meant to be copied as a template for new domains and anchors the core tests. It is intended to stay standalone: it depends on no module, and no module depends on it. Nothing enforces this.

## Key elements
- **Default export** (`satisfies AppModule`): the manifest. Its fields are:
  - `name: 'notes'`.
  - `mounts`: mounts `router` from `./routes` at `/notes`.
  - `config`: `[notesConfig.slice]`.
  - `rateLimits`: `notesRateLimits`.
  - `publicEvents`: see below.
  - `sitemapSources`: `{ notes: notesSitemapSource }`.
  - `imageTargets`: maps `NOTE_IMAGE_COLLECTION` to `noteRepository.writebackImage`, which is where the image pipeline writes a finished digest back.
  - `translatables`: a `note` entry with collection and cache tag `notes`, plus `noteRepository.translatable` and `noteTranslationFieldRules`. `title` is the default-language column. Other languages live in `locales`' own rows, which go with the note.
  - `personalData`: one `notes` section with `collect: collectPersonalData` and an `erase` that calls `eraseForUser(userId, session)`.
  - `locales`: `path.join(__dirname, 'locales')`.
- **`publicEvents`** (local const): maps `NOTE_PUBLISHED` to a `PublicEventTarget`. Its `toPublicEvent` produces `{ eventType: 'note.published', data: { noteId, title } }`.

## Relationships
- `src/kernel/registry.ts` supplies the `AppModule` and `PublicEventTarget` types. Capabilities are exposed through the registry, so `webhooks` and `sitemap` consume them without importing this module.
- `src/kernel/events.ts` supplies `DomainEventMap`, which types the `NOTE_PUBLISHED` payload.
- `src/modules/notes/config.ts`, `rate-limits.ts`, `routes.ts`, `sitemap.ts` and `events.ts` provide the config slice, rate limits, router, sitemap source and `NOTE_PUBLISHED`.
- `src/modules/notes/model.ts` provides `noteTranslationFieldRules`.
- `src/modules/notes/repository.ts` provides `writebackImage` and `translatable`.
- `src/modules/notes/services/cover.ts` provides `NOTE_IMAGE_COLLECTION`.
- `src/modules/notes/services/personal-data.ts` provides the export and erasure functions. Erasure is exercised by `tests/integration/erasure.test.ts`.
- `src/modules/notes/module.yaml` is a sibling manifest-related file in the module.
- `src/modules/notes/tests/unit/manifest.test.ts` and `tests/cross-cutting/webhook-event-producers-core.test.ts` test the manifest and its webhook events.

## Notes
- The header table maps each optional capability to its files and manifest entry. Each capability can be deleted on its own. Some are found by name (`metrics`, `probes`, `analytics`) or come from the route (`idempotencyKey` in `./routes.ts`) rather than from manifest entries.
- The header says the module's shape should not change lightly, because copies and tests rest on it. This is a convention, not enforced.
- The erasure comment says it deletes the notes and every translated title inside its transaction.
