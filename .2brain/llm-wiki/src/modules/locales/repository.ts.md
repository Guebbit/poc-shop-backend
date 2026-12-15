---
source: src/modules/locales/repository.ts
source_sha256: c3a5ad6da052b6a73ecfd45dcdd96758b47455335ca93db812a2e3831d8c6cba
context_sha256: 1b9699be357af5e0a010425c253238ff469ba801cd6c97f30c2b52bdc4de013d
generated_at: 2026-12-14T12:53:19.006144+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/repository.ts

## Purpose
Holds the queries for the two locale collections: languages (`localeModel`) and entries (`localeEntryModel`). It also enforces one invariant. Every write to `localeentries` goes through a function here that also bumps the language's `revision`, and the rows and the bump share one transaction. The `revision` is what clients use to decide when to re-download. It is also the `If-Match` fence for imports, so a row written before its bump could let a stale import through.

## Key elements
- **Types:** `EntryInput` (`key`, `value`), `EntryChange` (`value` may be `null` to delete the key), and `ImportCounts` (`created`, `updated`, `removed`).
- **`localeBase` / `entryBase`:** repositories built with `createRepository`.
  - `localeBase` searches by exact `tag` and boolean `active`.
  - `entryBase` has one text filter over both `key` and `value`, plus an exact `app` filter.
- **`findByTag`:** looks up a language by normalized tag.
- **`listInactiveTags` / `listActiveTags`:** the distinct tags of languages switched off or on. These feed the public manifest and the served-language list.
- **`list(scope?)`:** all languages sorted by tag, deliberately unpaginated.
- **`countEntriesByLocale`:** one aggregate that counts entries per locale. It counts only frontend apps' rows (`frontendAppIds()`), and it feeds the manifest's `entryCount`.
- **`listEntries(locale, app)`:** the rows for one language and app, sorted by key so builds are byte-stable.
- **`listEntriesByApp(app)`:** every row of one app across all languages, sorted by `(locale, key)`. It is used for the override overlay.
- **`listKeys`:** keys only, for the per-write collision check.
- **`bumpRevision(tag, session?)`:** an atomic `$inc` on `revision` with `timestamps: false`. It returns the new value.
- **`fenceRevision(tag, session)`:** checks the open `If-Match` precondition inside the import transaction. It throws `PreconditionFailedError` if no language row carries one of the tag's revisions. With no precondition open, it makes no query.
- **`valuesByKey`:** a key-to-value map, which an import diffs against.
- **`currentRevision`:** reads the revision without bumping it.
- **`createEntry`, `saveEntryValue`, `removeEntry`:** single-entry writes, each run inside `withTransaction` together with the bump.
  - `saveEntryValue` skips both the write and the bump when the value is unchanged.
- The file also begins a bulk-import write function ("write a whole set of entries, and bump once for the batch"), and `EntryChange`/`ImportCounts` are its types. The remaining exports are not covered here.

## Relationships
- **`./model`:** supplies the Mongoose models, the transforms (`applyLocaleTransform`, `applyLocaleEntryTransform`, `applyTranslationTransform`) and `normalizeTag`. It also supplies the document types.
- **`./apps`:** `frontendAppIds()` restricts entry counts to downloadable apps.
- **`@infrastructure/persistence/create-repository`:** builds the base repositories.
- **`@infrastructure/persistence/versioning`:** provides `preconditionFilter` and `PreconditionFailedError`, which `fenceRevision` uses. It also exports `fencedSave` and `rearmPrecondition`.
- **`@infrastructure/persistence/changes`:** `setAndUnset` is imported.
- **`@infrastructure/runtime/database`:** `withTransaction` supplies the sessions for the atomic write-and-bump.
- **`@infrastructure/i18n`:** `canonicalLocale` and `getFallbackLocale` are imported.
- **Other imports:** `node:crypto`'s `createHash`, the `Translation*` types from `@types`, and the `Language`, `LocaleEntry` and `LocaleApp` types.
- **Neighbors:** the `services/` modules (`entries`, `keys`, `capabilities`), `module.ts` and `scenarios/locales.ts` sit next to this file in the graph. They are presumably its consumers.

## Notes
- Each `listEntries*` query is narrowed by app inside the repository, because apps share key names. A build over every app would nest the API's `generic` strings over a client's.
- `bumpRevision` uses `$inc` instead of read-modify-write, so two concurrent imports produce two bumps.
- `saveEntryValue` uses `findOneAndUpdate` instead of `save()`. The driver can re-run a transaction callback on a transient conflict, and a document already saved by the first run would turn the retry's `save()` into a silent no-op that still bumps. `runValidators: true` keeps schema validation.
- `bumpRevision` passes `timestamps: false`, so a dictionary write does not move the edit counter that a name-edit form's `If-Match` compares against.
- `fenceRevision` reads inside the import transaction. A bump that lands afterwards conflicts with the import's own bump, and the whole attempt re-runs.
