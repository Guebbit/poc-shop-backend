---
source: src/modules/notes/asyncapi.domain-events.yaml
source_sha256: 24225413f9737f5f4c347564fd8c8898b708ec4cdce0e642de004de6735df2e9
context_sha256: c62622410de60a310a1e024f7addeee7e190dfa3103faf811be50b09316a1d36
generated_at: 2026-12-14T12:57:13.865283+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment declaring the domain events the note module emits. Per its header comment, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml`, is backend-only, and is a fragment rather than a standalone document.

## Key elements
- **Channel `domain.note.published`**: address `note.published`. It fires when a note moves to `published`, either for the first time or after being archived. It is marked `x-transport: outbox` and carries the `NotePublishedDomainEvent` message.
- **Operation `domainNotePublished`**: `action: send` on the channel above. It references the channel's `NotePublishedDomainEvent` message.
- **Message `NotePublishedDomainEvent`** (title "Note published"): its payload is `NotePublishedDomainEventPayload`.
- **Schema `NotePublishedDomainEventPayload`**: an object with the required string fields `noteId`, `userId` and `title`. `additionalProperties` is `false`.

## Relationships
- `src/modules/orders/asyncapi.domain-events.yaml` is the orders module's counterpart. It is presumably a fragment of the same kind for that module's events. Its content isn't shown here.
- `src/modules/notes/asyncapi.webhooks.yaml` is a sibling spec in the same module. Nothing in this file references it directly.

## Notes
- The header comment says the contents are merged into `shared/contracts/asyncapi.domain-events.yaml`. That file is not a graph neighbor.
- The `$ref` values are local (`#/channels/...`, `#/components/...`). They only resolve once the fragment is merged into a full document.
- `x-transport: outbox` is a custom extension. This file does not say how it is interpreted.
- The payload sets `additionalProperties: false`, so extra fields are rejected. Any new payload field must be added to both `properties` and, if mandatory, `required`.
