---
source: src/modules/notes/events.ts
source_sha256: ee19d9bc12432cc23e5083c1695f5bf30d3e618d33a660ba22e2d9ba9a21d4f3
context_sha256: 810b70c650648750ed3c3f62ca37db09c310060d15c7e96a1bb482d613cc88c3
generated_at: 2026-12-15T06:17:43.232312+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/events.ts

## Purpose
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
