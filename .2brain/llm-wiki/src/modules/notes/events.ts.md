---
source: src/modules/notes/events.ts
generated_at: 2026-12-19T11:36:03.206763+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/events.ts

## Purpose
Declares the domain event names the notes module emits. Currently this is just `note.published`. The name is defined in one place so other code can reference it as a typed constant instead of a string literal. The events themselves are specified in `./asyncapi.domain-events.yaml`. The file's header says `note.published` also becomes a public webhook through `module.ts`'s `publicEvents`.

## Key elements
- `NOTE_PUBLISHED`: the constant `'note.published'`. It uses `satisfies DomainEventName`, so the compiler checks it against the kernel's event-name type. The doc comment points to the `note.published` channel in `asyncapi.domain-events.yaml`.

## Relationships
- `src/kernel/events.ts`: supplies the `DomainEventName` type, which is imported type-only. It is used to check the constant.
- `src/modules/notes/module.ts`: per the file header, this is where `note.published` is exposed as a public webhook, via `publicEvents`.
- `src/modules/notes/services/transition.ts`, `src/modules/notes/index.ts`, `src/modules/notes/tests/integration/service.test.ts` and `src/modules/notes/tests/unit/manifest.test.ts` are graph neighbors. Their specific use of this constant is not visible in this file.

## Notes
- Adding or renaming an event means keeping this file in sync with `asyncapi.domain-events.yaml` and the kernel's `DomainEventName`. This follows from the `satisfies` check and the file header.
- Per the header, delete this file if the module announces nothing to the rest of the app.
- The header's `@see` link is `docs/understand/events-and-logging.md#the-domain-event-bus-and-what-it-is-not`.
