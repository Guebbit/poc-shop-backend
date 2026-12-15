---
source: src/modules/notes/asyncapi.webhooks.yaml
generated_at: 2026-12-15T06:17:23.922416+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/asyncapi.webhooks.yaml

## Purpose
An AsyncAPI fragment that declares the `notes` module's single outbound webhook event, `note.published`. It is not a standalone document. Per its header comment, it is merged into the `webhooks` section only while the module exists, so removing the module removes its events from the contract.

## Key elements
- **Channel `note.published`**: address `note.published`, marked `x-read-rule: public`. It is delivered to the `#/servers/subscriberEndpoint` server.
- **Operation `webhookNotePublished`**: `action: send` on that channel. It maps one-to-one to the `note.published` domain event. It fires each time a note moves to `published`, including after being archived and restored.
- **Message `NotePublishedEvent`**: uses `#/components/schemas/WebhookHeaders` as headers and `NotePublishedEnvelope` as payload.
- **Schema `NotePublishedEnvelope`**: the Standard Webhooks envelope `{ type, timestamp, data }`. `type` is the enum `note.published`, `timestamp` is a `date-time` string, and `data` is `NotePublishedPayload`. `additionalProperties` is false.
- **Schema `NotePublishedPayload`**: requires `noteId` (a `#/components/schemas/Id` ref) and `title` (the fallback-language title). `additionalProperties` is false.

## Relationships
- `asyncapi.domain-events.yaml` is the sibling file for the module's domain events. The operation description says this webhook is one-to-one with the `note.published` domain event.

## Notes
- The `#/servers/subscriberEndpoint`, `#/components/schemas/WebhookHeaders` and `#/components/schemas/Id` refs are defined outside this file, so it is incomplete on its own and resolves only after bundling.
