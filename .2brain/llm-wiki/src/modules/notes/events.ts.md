---
source: src/modules/notes/events.ts
source_sha256: ee19d9bc12432cc23e5083c1695f5bf30d3e618d33a660ba22e2d9ba9a21d4f3
context_sha256: 810b70c650648750ed3c3f62ca37db09c310060d15c7e96a1bb482d613cc88c3
<<<<<<< HEAD
generated_at: 2026-12-15T06:17:43.232312+00:00
=======
generated_at: 2026-12-19T06:22:24.571046+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/events.ts

## Purpose
<<<<<<< HEAD
Declares the domain event names that the notes module emits. Currently it holds one constant, `note.published`, which mirrors the channel of the same name in `./asyncapi.domain-events.yaml`. According to the file's header, this event also becomes a public webhook through `publicEvents` in `module.ts`. The header also says the file can be deleted if a module announces nothing to the rest of the app.

## Key elements
- `NOTE_PUBLISHED`: the string constant `'note.published'`. It uses `satisfies DomainEventName`, so the compiler checks it against the kernel's event-name type.

## Relationships
- `src/kernel/events.ts`: supplies the `DomainEventName` type that `NOTE_PUBLISHED` is checked against.
- `src/modules/notes/module.ts`: per the file header, uses the event through its `publicEvents`, which makes the event a public webhook.
- `src/modules/notes/index.ts`, `src/modules/notes/services/transition.ts`, `src/modules/notes/tests/integration/service.test.ts` and `src/modules/notes/tests/unit/manifest.test.ts` are listed as graph neighbors. The file's content does not show how they use it.

## Notes
- Keep the constant in sync with the `note.published` channel in `asyncapi.domain-events.yaml`. The type check only validates against `DomainEventName`.
- The header points to `docs/understand/events-and-logging.md#the-domain-event-bus-and-what-it-is-not` for background.
=======
Declares the domain event names that the notes module emits, as typed constants. Currently it holds only `note.published`, which is defined in `./asyncapi.domain-events.yaml` and is also exposed as a public webhook through `publicEvents` in `module.ts`. The file header says to delete it if a module announces nothing to the rest of the app.

## Key elements
- `NOTE_PUBLISHED` — the string constant `'note.published'`. It uses `satisfies DomainEventName` (imported from `@kernel/events`), so the compiler checks the name against the kernel's known event names. The constant still has the literal type `'note.published'`.

## Relationships
- `src/kernel/events.ts` — supplies the `DomainEventName` type that `NOTE_PUBLISHED` is checked against.
- `src/modules/notes/module.ts` — per the file header, it exposes this event as a public webhook through `publicEvents`.
- `src/modules/notes/index.ts`, `src/modules/notes/services/transition.ts`, and the integration and unit tests (`src/modules/notes/tests/integration/service.test.ts`, `src/modules/notes/tests/unit/manifest.test.ts`) are graph neighbors of this file. Their exact use of the constant isn't visible from this file.

## Notes
- The event's schema lives in the `note.published` channel of `asyncapi.domain-events.yaml`. Keep the constant and that channel in sync.
- The header links to `docs/understand/events-and-logging.md#the-domain-event-bus-and-what-it-is-not`.
>>>>>>> core
