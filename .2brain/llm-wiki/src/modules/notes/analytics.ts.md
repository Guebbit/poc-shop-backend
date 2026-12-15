---
source: src/modules/notes/analytics.ts
source_sha256: 8a45c161a5a047fe5b12313a7d08a37572a2684654c7f72d2eb2b69759b1933b
context_sha256: 331829c9b232661466b24657dc2c5d3b96429f8de3ba57f90949876fedbb4f5a
generated_at: 2026-12-14T12:57:03.444428+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/analytics.ts

## Purpose
Declares the analytics event names the `notes` module fires and registers them in the analytics port's app-wide event-name union. Per its header, the module currently fires one event, `note_published`, when a publish lands. The file can be deleted if the module reports nothing to analytics (along with the `emitAnalyticsEvent` call).

## Key elements
- `notesAnalyticsEvents` (re-export): the module's event names, imported and re-exported from `./rules.generated`. The source comment says they are generated from `rules.yaml`.
- `declare module '@infrastructure/observability/analytics'` augmentation: adds a `notes` entry to `AnalyticsEventMap`. Its type is the union of the values of `notesAnalyticsEvents`.

## Relationships
- `src/modules/notes/services/transition.ts`: a graph neighbor. This file doesn't show how it uses these names, but the header ties `note_published` to publishing, and the `emitAnalyticsEvent` call it mentions is presumably made there.
- `src/modules/notes/tests/unit/analytics.test.ts` and `tests/unit/infrastructure/observability/analytics.test.ts`: neighbor tests, probably covering the event names and the port's behavior. Their contents aren't visible here.

## Notes
- The event names come from `./rules.generated`, which this file imports and re-exports without defining names itself. Edit `rules.yaml` and regenerate, not this file, to change event names.
- This file extends the `AnalyticsEventMap` interface of the analytics port (`@infrastructure/observability/analytics`) through module augmentation, so the app-wide event-name union grows with each enabled module.
- The file has no runtime logic. The augmentation affects types only.
- Naming conventions are documented in `docs/understand/analytics.md#naming`.
