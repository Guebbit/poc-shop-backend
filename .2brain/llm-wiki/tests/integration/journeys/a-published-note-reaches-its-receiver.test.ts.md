---
source: tests/integration/journeys/a-published-note-reaches-its-receiver.test.ts
source_sha256: c986e1013be2b4a1f6cdca8be2a1fcab210d58c05455621cb403ad9270da1f41
context_sha256: cfe961097ffb19217a19edabd0cc939e5d50c1c76c96839db18c710977a5b561
generated_at: 2026-12-14T15:39:24.541899+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/a-published-note-reaches-its-receiver.test.ts

## Purpose
An end-to-end integration journey test spanning the `notes` and `webhooks` modules (marked `// requires-module: notes, webhooks`). It checks that a webhook subscription to `note.published` yields exactly one signed delivery when a note is published. Nothing is sent for a draft, and a second publish is refused with 409 and sends nothing more. Each module's own rules are tested elsewhere.

## Key elements
- `receiver` (module-level, `WebhookReceiver | undefined`): the receiver for the current case. An `afterEach` hook stops it and resets it to `undefined`.
- The single `it(...)` case runs these steps:
  1. Start a webhook receiver.
  2. As `admin`, `POST /webhooks/subscriptions` with `{ url: <receiver>/hook, eventTypes: ['note.published'] }`. The response is parsed with `CreateWebhookSubscription201Response` and the signing `secret` is extracted. The test throws if no secret is returned.
  3. As an `editor`, `POST /notes` to create the draft. The response is parsed with `CreateNote201Response`.
  4. Assert that nothing has been received yet.
  5. `POST /notes/:id/publish` expects 200. Exactly one delivery must arrive, with `signed === true`, `type === 'note.published'`, and `body.data` equal to `{ noteId, title: 'Launch day' }`. No account id may appear.
  6. A second publish expects 409, and the received count stays at 1.
- `received()` (local helper): runs `drain('sweep:webhook-retries')`, then returns `endpoint.received([secret])`.

## Relationships
- `tests/support/contract.ts`: imported for its side effects (`import '@tests/contract'`).
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module level to prepare the test database.
- `tests/support/http.ts`: provides `api()`, `authenticateAs('admin')` and `authenticateAsRole('editor')`, used to make requests and obtain bearer tokens.
- `tests/support/body-of.ts`: `bodyOf(response, Schema)` parses response bodies against the Zod response schemas.
- `tests/support/drain.ts`: `drain('sweep:webhook-retries')` runs the delivery sweep before each check of received deliveries.
- `tests/support/webhook-receiver.ts`: `startWebhookReceiver()` provides the endpoint. Its `url`, `received([secret])` and `stop()` are used, and `received` yields deliveries exposing `signed`, `type` and `body`.
- `tests/support/api.ts`: listed as a graph neighbor, but this file does not import it directly. It imports `api` from `@tests/http`.

## Notes
- Deliveries only show up after the `sweep:webhook-retries` drain, so every assertion on received deliveries goes through `received()`.
- The `data` payload assertion checks the public projection: only `noteId` and `title`, with no account id.
- The receiver is verified against the subscription's `secret`, which is how `signed` is determined.
