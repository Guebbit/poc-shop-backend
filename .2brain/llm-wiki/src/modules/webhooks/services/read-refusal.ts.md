---
source: src/modules/webhooks/services/read-refusal.ts
source_sha256: a8d66583dfb0d2439c1c350ce0d08fe2c30b4f344b120b9338d99277228b9a4e
context_sha256: f972969f454c5083469aec062a6f4927ee38f56fa26d705c4a11b52d8a467d6e
generated_at: 2026-12-14T14:57:25.811703+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/services/read-refusal.ts

## Purpose
Defines the single refusal returned when a caller tries to give a webhook receiver events they are not allowed to read. It is shared by every write that hands an event stream to a receiver (create, update, secret rotation) and by replay, so they all return the same error.

## Key elements
- `rejectEventReadRequired(names)`: takes a readonly list of unreadable event names and returns a `ResponseReject`. The result is a 403 with code `ERROR_CODES.WEBHOOK_EVENT_READ_REQUIRED`. Its message is the i18n string `webhooks.event-read-required`, with the names joined by `", "` as the `names` parameter. The doc comment says the names come from `unreadableEventTypes`.

## Relationships
- `@infrastructure/http/response` (`src/infrastructure/http/response.ts`): provides `generateReject` and the `ResponseReject` type. This file uses them to build the 403 response.
- `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`): provides `t`, which localizes the message.
- `deliveries.ts` and `subscriptions.ts` (same directory): neighbors in the dependency graph. By the module's own description, the shared callers are the subscription writes (create, update, secret rotation) and replay. The file itself does not import them.
- `src/infrastructure/i18n/context.ts` is a graph neighbor, but this file doesn't use it directly.

## Notes
- The function only builds the rejection. It does not decide which events are unreadable, so callers must compute the names themselves.
- The error is returned as a value (`ResponseReject`), not thrown.
- The error code comes from `ERROR_CODES` in `@api/error-codes`, which is not one of the graph neighbors.
