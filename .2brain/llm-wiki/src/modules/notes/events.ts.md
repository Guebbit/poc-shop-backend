---
source: src/modules/notes/events.ts
generated_at: 2026-12-14T12:59:37.319556+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/events.ts

## Purpose
Declares the domain event names that the notes module emits, as typed constants. The events themselves are defined in `./asyncapi.domain-events.yaml`. This file currently holds one event, `note.published`. The file's own docs say it can be deleted if the module announces nothing to the rest of the app.

## Key elements
- `NOTE_PUBLISHED` — the string constant `'note.published'`. It is checked with `satisfies DomainEventName`, so the literal type is kept and the compiler verifies the name is a valid kernel event name. It corresponds to the `note.published` channel in the AsyncAPI YAML.

## Relationships
- `src/kernel/events.ts` — supplies the `DomainEventName` type that `NOTE_PUBLISHED` is checked against.
- `src/modules/notes/module.ts` — per the file's header, `note.published` also becomes a public webhook through `module.ts`'s `publicEvents`.
- `src/modules/notes/services/transition.ts`, `src/modules/notes/index.ts`, and the integration and unit tests (`service.test.ts`, `manifest.test.ts`) are listed as graph neighbors. The file content does not show how they use it.

## Notes
- Adding an event means declaring it in the AsyncAPI YAML and adding a matching constant here. The `satisfies` check ties the name to the kernel's `DomainEventName` type.
- The file's `@see` link is `docs/understand/events-and-logging.md#the-domain-event-bus-and-what-it-is-not`.
