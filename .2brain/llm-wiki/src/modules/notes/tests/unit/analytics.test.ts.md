---
source: src/modules/notes/tests/unit/analytics.test.ts
source_sha256: 8283ccd35f65b785407c65082d0b8da29d2a5ed0fba18f807be0402ca8b5701f
context_sha256: 0c9b2729a7910a2525a81894e6ca1183ddc9be6e4198eac5d2211fdb07c6cdd7
generated_at: 2026-12-14T13:06:12.960370+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/unit/analytics.test.ts

## Purpose
Unit test that pins the notes module's analytics event vocabulary string by string. The constant's name can be refactored freely, but the emitted string values are what Umami keys its series on, so they must not change by accident.

## Key elements
- **Spelling test** ("spells every event exactly as the dashboards expect"): asserts `notesAnalyticsEvents` deep-equals `{ NOTE_PUBLISHED: 'note_published' }`. Adding, removing, or renaming an event or value fails this test.
- **Union registration test** ("registers its events in the app-wide union"): assigns `notesAnalyticsEvents.NOTE_PUBLISHED` to a variable typed `AnalyticsEventMap['notes']`, then checks it equals `'note_published'`.

## Relationships
- `src/modules/notes/analytics.ts`: the subject under test. The test imports `notesAnalyticsEvents` from `../../analytics`.
- `src/infrastructure/observability/analytics/index.ts`: supplies the `AnalyticsEventMap` type (type-only import). The `notes` key of that map must accept the module's event values. The test relies on the module's `declare module` augmentation to provide that key.

## Notes
- The union-registration check only works at type-check time. If the `declare module` augmentation were dropped, the module would still compile on its own. The failure shows up only here, as a type error on the `AnalyticsEventMap['notes']` assignment. The runtime `expect` adds little beyond that.
- When you intentionally add or change an event, update the expected object in the first test. Changing an existing string also affects the Umami dashboards.
