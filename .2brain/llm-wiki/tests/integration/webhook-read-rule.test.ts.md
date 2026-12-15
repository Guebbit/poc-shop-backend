---
source: tests/integration/webhook-read-rule.test.ts
source_sha256: 54e2693fd193e514c34c542a0b58c4f8334074689d98a2e7a1685cf4dbf5669f
context_sha256: 273a0c448063ac4d5c7259c66c67a9c10360f40299939d7c66083bc3d1e43089
generated_at: 2026-12-14T15:52:54.786402+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/webhook-read-rule.test.ts

## Purpose
HTTP-level integration test, run through the real app, checking that an API key holding only webhook permissions cannot subscribe to events whose read rule it lacks. It also checks that the event catalogue reports this in advance via `actions.subscribe`.

## Key elements
- `inAWeek()`: returns an ISO timestamp 7 days ahead, used as the key's `expiresAt`.
- `webhookOnlyKey()`: creates a user (`minter@example.com`), authenticates as `admin`, and POSTs `/api-keys` with permissions `create:WebhookSubscription` and `read:WebhookSubscription`. It returns `Bearer <secret>`, with the response parsed against `CreateApiKey201Response`.
- Test "is refused a user.updated subscription, naming the event": POSTs `/webhooks/subscriptions` with `eventTypes: ['user.updated']`. It expects 403, error code `WEBHOOK_EVENT_READ_REQUIRED`, and a message containing `user.updated`.
- Test "sees in the catalogue which events it may not subscribe to": GETs `/webhooks/events` (parsed with `ListWebhookEvents200Response`) and maps each event name to `actions.subscribe`. It expects `user.updated` to be `false` and `note.published` to be `true`.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` is called at module level to prepare the test database.
- `@tests/http` (`tests/support/http.ts`): supplies `api()` for requests and `authenticateAs('admin')` for the admin bearer token.
- `@tests/body-of` (`tests/support/body-of.ts`): `bodyOf()` parses responses against the Zod response schemas.
- `@tests/contract` (`tests/support/contract.ts`): imported for its side effects only.
- `@modules/users/tests/factories` (`src/modules/users/tests/factories.ts`): `createUser()` seeds a user.
- `tests/support/api.ts` is a graph neighbor, but this file doesn't import it directly.

## Notes
- The read rule is per event, not blanket. `note.published` is public and has no read rule, so the same key can subscribe to it.
- The key is created fresh in each test by `webhookOnlyKey()`, and `setupTestDb()` handles DB state between tests.
