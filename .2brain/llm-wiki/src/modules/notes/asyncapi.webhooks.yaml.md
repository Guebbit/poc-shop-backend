---
source: src/modules/notes/asyncapi.webhooks.yaml
generated_at: 2026-12-14T12:57:24.790347+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/asyncapi.webhooks.yaml

## Purpose
AsyncAPI fragment declaring the `notes` module's single outbound webhook, `note.published`. It is not a standalone document. It refs `#/servers/subscriberEndpoint` and `#/components/schemas/WebhookHeaders`, which `src/modules/webhooks/asyncapi.yaml` declares. Because it lives in the module, the event leaves the contract if the module is deleted.

## Key elements
- **Channel `note.published`**: address `note.published`, marked `x-read-rule: public`, served by the `subscriberEndpoint` server. It carries the `NotePublishedEvent` message.
- **Operation `webhookNotePublished`**: `action: send` on that channel. It maps one-to-one to the `note.published` domain event and fires each time a note moves to `published`, including after being archived and restored.
- **Message `NotePublishedEvent`**: headers are `WebhookHeaders`. The payload is `NotePublishedEnvelope`.
- **Schema `NotePublishedEnvelope`**: the Standard Webhooks envelope `{ type, timestamp, data }`. `type` is an enum with the single value `note.published`, and `timestamp` is a `date-time` string. `data` is a `NotePublishedPayload`. No additional properties are allowed.
- **Schema `NotePublishedPayload`**: requires `noteId` (a `#/components/schemas/Id` ref) and `title` (the fallback-language title). No additional properties are allowed.

## Relationships
- Its sibling `src/modules/notes/asyncapi.domain-events.yaml` declares the module's domain events. The operation description states that this webhook corresponds one-to-one with the `note.published` domain event.

## Notes
- The `$ref`s resolve only after bundling. The file does not validate in isolation.
- The header comments say a bundler script merges this fragment into the `webhooks` section only while the module exists, and that `GET /webhooks/events` lists the event only while the module is registered.
- The YAML only describes the event. The header comments say the module's `publicEvents` is what actually fires it.
