---
source: tests/integration/journeys/an-integrator-start-to-finish.test.ts
source_sha256: d9823aaf09f3fab5556069c48f78878e53aa5aeb0d8bc05a128d9250d319fd89
context_sha256: dea04e44ba168b03c75e3d3caf7cf13bafaf7e25931416e125abd05a1c367aed
generated_at: 2026-12-19T12:35:27.716402+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/an-integrator-start-to-finish.test.ts

## Purpose
An end-to-end integration journey. An admin mints a machine API key, and the integrator uses it to subscribe a webhook endpoint to all events (`*`). A customer then buys, fails a card, pays, receives, returns and cancels, and the delivery sweep runs after every step. The test asserts that the endpoint gets each event once, signed, in the order the shop caused them, and that revoking the key cuts off access. Replay is deliberately not covered (the frontend journeys walk it).

## Key elements
- **`setupTestDb()` / `beforeEach(seedStartingRates)`**: set up the test database and seed the starting tax rates for every case.
- **`receiver` / `afterEach`**: holds the `WebhookReceiver` for the current case and stops it after each test.
- **`inAWeek()`**: returns an ISO timestamp 7 days ahead, used as a key's `expiresAt`.
- **Test `delivers every event once, signed, in causal order`**:
  - The admin creates an API key via `POST /api-keys`. Its permissions are the webhook create/read rules plus the read rules for each event (`display:Order`, `display:Payment`, `read:Return`, `read:User`).
  - The key creates a `*` webhook subscription pointing at the receiver, and the response must carry a signing `secret`.
  - The local `arrivals()` helper drains `sweep:webhook-retries`, takes only the events that arrived since its last call (tracked with the `seen` counter), and returns their types sorted by name.
  - The journey runs in this order: order A is placed, a card is declined, then a good card pays. Staff process, ship and deliver it. The customer opens a return and staff receive it, which triggers the refund. Order B is placed, then canceled.
  - Per-step event lists are compared with an exact expected sequence (for example `['order.paid', 'payment.succeeded']`).
  - Across all events, every one must be signed, event ids must be unique, and 11 distinct event types must appear.
  - Finally the key works (200), the admin deletes it (204), and the key then gets 401.
- **`adminWithKey(n)`**: creates a verified admin user, logs in, and mints a key with only `read:WebhookSubscription`. It returns `{ user, key }`.
- **Test `a key follows its minter`**: one key's minter is demoted to `editor` and the other's is deactivated. The demoted minter's key then gets 403, and the banned minter's key gets 401.

## Relationships
- `tests/support/http.ts`: provides `api`, `authenticateAs` and `loginBearer` for requests and auth.
- `tests/support/body-of.ts`: `bodyOf` validates response bodies against generated Zod response schemas.
- `tests/support/contract.ts`: imported for its side effects (`@tests/contract`).
- `tests/support/setup-test-db.ts`: `setupTestDb` handles DB lifecycle.
- `tests/support/drain.ts`: `drain` runs the `sweep:webhook-retries` job to deliver pending webhooks.
- `tests/support/webhook-receiver.ts`: `startWebhookReceiver` is the local endpoint that records and verifies signed deliveries (`received([secret])`).
- `tests/support/journey-orders.ts`: `newShopper`, `placeOrder`, `openIntent` and `confirmCard` drive the customer's shopping flow.
- `tests/support/api.ts`: a graph neighbor, but not imported directly by this file.
- `src/modules/users/tests/factories.ts`: `createUser` creates the admin users for the key tests.
- `src/modules/products/tests/factories.ts`: `createProduct` creates the dog food product.
- `src/modules/tax-rules/tests/factories.ts`: `seedStartingRates` seeds the tax rates.

## Notes
- The key needs the read rule for each event type besides the webhook rules, because `*` subscribes to all events (see the in-code comment).
- A banned minter's key yields 401 because the key no longer resolves as a credential. A demoted minter's key yields 403 because the permission rule fails. Neither key is modified directly.
- Event assertions are sorted by name within each step, so ordering is checked between steps rather than within one.
