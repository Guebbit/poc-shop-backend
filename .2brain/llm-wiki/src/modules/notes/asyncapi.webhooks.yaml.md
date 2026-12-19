---
source: src/modules/notes/asyncapi.webhooks.yaml
<<<<<<< HEAD
generated_at: 2026-12-15T06:17:23.922416+00:00
=======
generated_at: 2026-12-19T06:22:04.709304+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/asyncapi.webhooks.yaml

## Purpose
<<<<<<< HEAD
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
=======
AsyncAPI fragment declaring the notes module's single outbound webhook, `note.published`. It exists so the notes module owns its webhook contract. The event is documented in the bundled AsyncAPI document only while the module exists.

## Key elements
- **Channel `note.published`**: address `note.published`, marked `x-read-rule: public`. It is delivered to `#/servers/subscriberEndpoint` and carries the `NotePublishedEvent` message.
- **Operation `webhookNotePublished`**: `action: send` on that channel. The description says it maps one-to-one to the `note.published` domain event and fires each time a note moves to `published`, including after being archived and restored.
- **Message `NotePublishedEvent`** (title "Note published"): headers are `WebhookHeaders`, payload is `NotePublishedEnvelope`.
- **Schema `NotePublishedEnvelope`**: the Standard Webhooks envelope `{ type, timestamp, data }`. All three fields are required. `type` is an enum with the single value `note.published`, `timestamp` is a `date-time` string, and `data` is `NotePublishedPayload`. Extra properties are not allowed.
- **Schema `NotePublishedPayload`**: requires `noteId` (a `#/components/schemas/Id` ref) and `title` (string, the fallback-language title). Extra properties are not allowed.

## Relationships
- **`src/modules/webhooks/asyncapi.yaml`**: the host document. This file refs `#/servers/subscriberEndpoint` and `#/components/schemas/WebhookHeaders`, which that file declares. It is not valid on its own.
- **`src/modules/notes/asyncapi.domain-events.yaml`**: the operation description says the webhook is one-to-one with the `note.published` domain event, which belongs to the notes module's domain events.

## Notes
- This is a fragment, not a standalone document. It has no `asyncapi` version or `info` block, and it also uses `#/components/schemas/Id`, which this file does not define.
- Per the header comment, a bundler merges it into the `webhooks` section only while the module exists, and `GET /webhooks/events` lists the event only while the module is registered. Deleting the module removes its events from the contract.
- The module's `publicEvents` is what actually fires the event.
>>>>>>> core
