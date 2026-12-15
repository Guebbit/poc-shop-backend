---
source: tests/integration/journeys/an-integrator-start-to-finish.test.ts
source_sha256: 1bccaf34a78d9bbd74af0513d255ba90853fff192ae59a351062ddb56d5145be
context_sha256: 68fe283dec5d8297080de2ed8c76d66ed53df48391ef57a8ac7e1be6a1afbc3c
generated_at: 2026-12-14T15:40:15.957322+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/an-integrator-start-to-finish.test.ts

## Purpose
An end-to-end integration journey that walks an API integrator through the whole lifecycle: an admin mints a machine credential (API key), the integrator uses it to subscribe a webhook endpoint to all events (`*`), a customer then runs through buying, a failed card, payment, shipping, delivery, return and cancellation, and finally the key is revoked. It verifies that the endpoint receives every event exactly once, signed, and in the order the shop caused them. Replay is deliberately not covered here (the frontend's journeys cover it).

## Key elements
- **`delivers every event once, signed, in causal order`**: the main test.
  - Creates a product (price 20.00, 10 on hand) and logs in as admin.
  - Mints an API key with these permissions: `create:WebhookSubscription`, `read:WebhookSubscription`, `display:Order`, `display:Payment`, `read:Return`, `read:User`. It then creates a `*` subscription with that key and asserts a signing `secret` is returned.
  - `arrivals()` drains `sweep:webhook-retries`, then returns the event types received since the last call, sorted by name.
  - Order A: placed, declined card (`pm_card_declined`), good card, `/process`, ship (with `Idempotency-Key`), deliver, customer return, staff receive.
  - Order B: placed, then canceled before payment.
  - Asserts the per-step arrivals list, that every delivery is signed, that event ids are unique, and that 11 distinct event types were seen.
  - Finally checks the key works (200), revokes it via `DELETE /api-keys/:id` (204), and checks it then gets 401.
- **`adminWithKey(n)`**: helper that creates a verified admin user, logs in, and mints a `read:WebhookSubscription` key. It returns `{ user, key }`.
- **`a key follows its minter`**: a test in which one minter is demoted to `editor` and another is deactivated. The demoted minter's key then gets 403, and the banned minter's key gets 401. Neither key is touched.
- **`inAWeek()`**: returns an ISO expiry timestamp one week out.
- **`receiver` / `afterEach`**: holds the webhook receiver and stops it after each case.

## Relationships
- `tests/support/setup-test-db.ts`: `setupTestDb()` sets up the database for the suite.
- `tests/support/http.ts`: provides `api()`, `authenticateAs`, and `loginBearer` for making requests and getting bearer tokens.
- `tests/support/body-of.ts`: `bodyOf` parses responses against the expected response schemas.
- `tests/support/drain.ts`: `drain` runs the `sweep:webhook-retries` delivery sweep.
- `tests/support/webhook-receiver.ts`: `startWebhookReceiver` is the local endpoint. It exposes `url`, `received([secret])` and `stop()`, and each received item has `type`, `id` and `signed`.
- `tests/support/journey-orders.ts`: shopper and order helpers `newShopper`, `placeOrder`, `openIntent` and `confirmCard`.
- `tests/support/contract.ts`: imported for its side effects via `@tests/contract`.
- `src/modules/products/tests/factories.ts`: `createProduct` seeds stock.
- `src/modules/users/tests/factories.ts`: `createUser` builds the admin minters.
- `tests/support/api.ts`: not imported directly by this file.

## Notes
- The key needs the read rule for each event type beside the webhook ones, because `*` subscribes to every event.
- A banned minter's key is refused as a credential (401). A demoted minter's key still resolves but lacks the permission (403).
- Event order is asserted per step with sorted type names, so events within one step are not order-checked against each other.
- The test relies on the sweep running after every step, rather than on a background worker.
