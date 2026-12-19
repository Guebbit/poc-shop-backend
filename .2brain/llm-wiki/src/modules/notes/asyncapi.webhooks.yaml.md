---
source: src/modules/notes/asyncapi.webhooks.yaml
generated_at: 2026-12-19T11:35:23.898439+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/asyncapi.webhooks.yaml

## Purpose
AsyncAPI fragment declaring the notes module's single outbound webhook, `note.published`. It is not a standalone document. The bundler merges it into the `webhooks` section only while the notes module exists, and the webhook events listing includes the event only while the module is registered. Removing the module removes its events from the contract.

## Key elements
- **Channel `note.published`**: marked `x-read-rule: public`, served via the `#/servers/subscriberEndpoint` server, with the message `NotePublishedEvent`.
- **Operation `webhookNotePublished`**: `action: send` on the `note.published` channel. It is one-to-one with the `note.published` domain event and fires each time a note moves to `published`, including after being archived and restored.
- **Message `NotePublishedEvent`** (`components.messages`): headers use `WebhookHeaders`, and the payload is `NotePublishedEnvelope`.
- **Schema `NotePublishedEnvelope`**: the Standard Webhooks envelope `{ type, timestamp, data }`. `type` is an enum with only `note.published` (titled `NotePublishedEventType`), `timestamp` is a `date-time` string, and `data` is `NotePublishedPayload`. All three are required, and additional properties are not allowed.
- **Schema `NotePublishedPayload`**: requires `noteId` (a ref to the shared `Id` schema) and `title` (the fallback-language title). Additional properties are not allowed.

## Relationships
- **`asyncapi.domain-events.yaml`**: the operation's description ties the webhook to the `note.published` domain event, which is presumably declared in that sibling file.

## Notes
- The file cannot be validated alone, because its `$ref`s (`#/servers/subscriberEndpoint`, `#/components/schemas/WebhookHeaders`, `#/components/schemas/Id`) resolve only after bundling into the host document.
- `title` is the fallback-language title only, not a localized set.
