---
source: tests/integration/journeys/a-receiver-that-stays-down.test.ts
source_sha256: 70653631fd5ae0ed02fb5d5e2415ebca1b5f962a915bfbe9914a3cef196b1ab5
context_sha256: 1a8e634190d9aadee9f1324b65d81094996d561a14311963d3280942118bb902
generated_at: 2026-12-14T15:39:39.612171+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/a-receiver-that-stays-down.test.ts

## Purpose
An end-to-end journey test for the webhooks auto-disable guard. A subscription points at an endpoint that always answers 500. The test checks that the subscription switches itself off only after five given-up retry chains and three days of failing. It also checks that staff are notified, that a system audit row is written, and that re-enabling the subscription starts a clean streak. It covers the chain across modules only; the retry ladder has its own tests.

## Key elements
- `receiver` / `afterEach`: holds the `WebhookReceiver` for the current case. Cleanup restores real timers and stops the receiver.
- `HOUR_MS`, `DAY_MS`: time constants.
- `runLadder()`: walks every pending chain to its end. It runs six `drain('sweep:webhook-retries')` sweeps and advances the clock 11 hours after each, which is past the longest 10-hour wait.
- The single test, `switches itself off after five dead chains and three failing days, then starts clean`. Its local helpers are:
  - `subscription()`: fetches the subscription via `GET /webhooks/subscriptions`.
  - `disabledNotices()`: lists `/notifications` filtered to code `notifications.staff.webhook-disabled`.
  - `placeOne()`: places one order, which produces one `order.created` event, using a fresh shopper each time.

## Test flow
1. Freeze the clock. Start a receiver that answers 500. Create a product. Authenticate as admin. Create a subscription for `order.created`.
2. Place five orders and run the ladder. The subscription is still `enabled: true` with `consecutiveFailures: 5`, and there are no disabled notices.
3. Advance 3 days, place one more order and run the ladder. The subscription is now `enabled: false` with `autoDisabledAt` set. There is exactly one staff notice with the subscription id in its params. The audit log has exactly one `system.webhook_subscription.auto_disabled` entry.
4. `POST /webhooks/subscriptions/:id/enable` returns 200. The subscription is enabled with `consecutiveFailures: 0` and no `autoDisabledAt`. The stored record has no `failingSince`.

## Relationships
- `setup-test-db` sets up the test database via `setupTestDb()`.
- `body-of` supplies `bodyOf`, which parses responses against the response schemas.
- `contract` is imported for its side effects.
- `http` supplies `api`, `authenticateAs` and `loginBearer` for authenticated requests.
- `clock` supplies `freezeDate` and `advanceDate`.
- `drain` runs the queued retry-sweep job.
- `webhook-receiver` provides the fake failing endpoint.
- `journey-orders` supplies `newShopper` and `placeOrder`.
- `src/modules/products/tests/factories.ts` supplies `createProduct`.
- `src/modules/webhooks/repository.ts` supplies `webhookSubscriptionRepository`, which is used to read the stored `failingSince` directly. It is the only direct repository access in the test.
- `tests/support/api.ts` is a graph neighbor, but the file imports `api` from `@tests/http` rather than from it.

## Notes
- Each order uses a new shopper because an account may hold only two unpaid orders.
- Five dead chains alone do not disable the subscription. The failing must also have lasted three days.
- `autoDisabledAt` on the wire distinguishes an automatic disable from a manual pause.
