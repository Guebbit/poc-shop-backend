---
source: src/modules/locales/tests/contract/translations-core.contract.test.ts
source_sha256: 54277ab02fa422472677f27a99097d7aa6aecbfa36688ac1a58e3a779d5ab6c5
context_sha256: 6d941a1609c11be7304a4274961faf55779e91f8f55cd9ce1e1e3df7baa3dfdf
generated_at: 2026-12-14T12:54:48.659854+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/contract/translations-core.contract.test.ts

## Purpose
Contract tests for the `/locales/translations/:entityType/:id` endpoints, using the core `note` entity type. It is the core twin of `translations.contract.test.ts`, which covers the shop's `product` type. It has the same branches, so the translation endpoint's contract stays proven when the shop modules are removed.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `describe('GET & PATCH ...')`: covers reads and merge-patch upserts.
  - GET on a note with no translation rows returns `200`, `translations: []` and `source.fields` equal to `{ title }`.
  - PATCH with `{ pt: { fields, origin: 'human' } }` returns `200` and one translation with `outdated: false`.
  - PATCH with a locale entry that has no `origin` returns `422`, because a merge patch has no default to apply.
  - A stale `If-Match` returns `412` and stores nothing. The test reads the ETag, edits the note's title through `PATCH /notes/:id`, then saves with the old tag. The entity's tag is shared with the notes endpoint.
  - An unregistered `entityType` such as `bogus` returns `404`.
  - `constructor`, `toString` and `__proto__` as `entityType` return `404`, because inherited properties are not registered types.
  - `null` or a full entry in the default language slot (`en`) returns `422`.
- `describe('PUT ...')`: covers full replacement.
  - A PUT that names only `pt` deletes the other seeded locale (`de`).
  - A PUT that omits `origin` stores `origin: 'human'`.
  - A PUT naming the default language returns `422`.

## Relationships
- `./support` (`createLanguage`): registers languages such as `pt` and `de` through the API before translations are written.
- `@modules/notes/tests/factories` (`createNote`): creates the note entity being translated.
- `@tests/http` (`api`, `authenticateAs`): the supertest client and an admin bearer token. The `@tests/...` imports presumably resolve to `tests/support/http.ts`, `tests/support/setup-test-db.ts` and `tests/support/contract.ts`.
- `@tests/contract`: imported for its side effects only. The file does not use it directly.
- `@tests/setup-test-db` (`setupTestDb`): the database lifecycle hook.
- `tests/support/api.ts`: related in the dependency graph, but not imported directly here.

## Notes
- The default language is `en`. Writes that target it are refused with `422`, in both PATCH and PUT.
- PATCH requires `origin` on each locale entry. PUT defaults `origin` to `human`.
- All tests authenticate as `admin`.
