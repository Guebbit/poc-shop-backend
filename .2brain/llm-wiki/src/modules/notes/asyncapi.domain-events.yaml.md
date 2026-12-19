---
source: src/modules/notes/asyncapi.domain-events.yaml
source_sha256: 24225413f9737f5f4c347564fd8c8898b708ec4cdce0e642de004de6735df2e9
context_sha256: 7d38c182ffe7cfb3585daaa11dc8076d7c60ba7533928db570eb78c6fc60e048
generated_at: 2026-12-19T11:35:14.293836+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment (not a full document) declaring the domain events the note module emits. Per its header comment, it is merged into the `domain-events` section of the shared domain-events contract and is backend-only.

## Key elements
- **Channel `domain.note.published`**: address `note.published`. Fires when a note moves to `published`, for the first time or after being archived. Marked `x-transport: outbox`. Carries the `NotePublishedDomainEvent` message.
- **Operation `domainNotePublished`**: `action: send`, bound to the channel above, referencing its `NotePublishedDomainEvent` message.
- **Message `NotePublishedDomainEvent`** (title "Note published"): its payload is `NotePublishedDomainEventPayload`.
- **Schema `NotePublishedDomainEventPayload`**: an object with required string fields `noteId`, `userId` and `title`. `additionalProperties` is `false`.

## Relationships
- Sibling contract fragments in the same module are `asyncapi.webhooks.yaml` and `openapi.yaml`. This file has no explicit `$ref` to either. Its `$ref`s are all internal to the file (`#/channels/...`, `#/components/...`).

## Notes
- It is a fragment, so the `$ref`s resolve only after the merge into the shared domain-events contract.
- `x-transport: outbox` is a custom extension. It marks the event's transport as outbox.
- The payload is strict: any extra property violates the schema.
- The event is described for both first publication and re-publication after archiving. The payload does not distinguish the two.
