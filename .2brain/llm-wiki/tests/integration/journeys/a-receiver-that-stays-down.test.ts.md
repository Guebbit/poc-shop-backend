---
source: tests/integration/journeys/a-receiver-that-stays-down.test.ts
source_sha256: a9e471527017d0999f2b640e4a30e2f51b280bd9aa64a1334e3dc16def708145
context_sha256: 24a52dd56ffe496793957b6908e6c68ee4f31044c9540723fc970ac98156ffbd
generated_at: 2026-12-19T12:35:10.477593+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/journeys/a-receiver-that-stays-down.test.ts

## Purpose
An integration "journey" test for webhook auto-disabling. A subscription points at an endpoint that always answers 500. The test checks that the subscription switches itself off only when two conditions both hold: five consecutive given-up retry chains (six attempts each) and at least three days of failing. It then checks the side effects (staff notification and system audit row) and that re-enabling through the API starts a clean streak. It covers the cross-module chain only. The retry ladder has its own tests.

## Key elements
- `setupTestDb()` and `beforeEach(seedStartingRates)`: provide a test database and seeded tax rates.
- `receiver` and `afterEach`: hold the webhook receiver for the case. The hook restores real timers and stops the receiver.
- `HOUR_MS` / `DAY_MS`: time constants used to move the frozen clock.
- `runLadder()`: runs `drain('sweep:webhook-retries')` six times, advancing the clock 11 hours after each. That is longer than the longest backoff wait (10 hours), so every pending chain reaches its end.
- Local helpers inside the test:
  - `subscription()`: lists subscriptions via the API and finds the one under test.
  - `disabledNotices()`: lists the admin's notifications, filtered to code `notifications.staff.webhook-disabled`.
  - `placeOne()`: creates a new shopper and places an order, which emits one `order.created`. A new shopper is used each time because an account may hold only two unpaid orders.
- The single test, "switches itself off after five dead chains and three failing days, then starts clean":
  1. Subscribes `/hook` on the receiver to `order.created` as admin.
  2. Places five orders and runs the ladder. Expects `enabled: true`, `consecutiveFailures: 5` and no notices.
  3. Advances 3 days, places one more order and runs the ladder. Expects `enabled: false` and `autoDisabledAt` defined. Expects exactly one staff notification carrying `subscriptionId`. Expects exactly one audit entry with action `system.webhook_subscription.auto_disabled`.
  4. POSTs `/webhooks/subscriptions/:id/enable`. Expects `enabled: true`, `consecutiveFailures: 0`, `autoDisabledAt` undefined, and `failingSince` undefined in the stored record.

## Relationships
- `tests/support/webhook-receiver.ts`: `startWebhookReceiver()` provides the fake endpoint, which `answerWith(500)` makes fail.
- `tests/support/http.ts`: `api`, `authenticateAs` and `loginBearer` supply HTTP calls and admin authentication.
- `tests/support/clock.ts`: `freezeDate` and `advanceDate` control time, which the three-day rule depends on.
- `tests/support/drain.ts`: `drain` runs the retry sweep job.
- `tests/support/body-of.ts`: `bodyOf` parses responses against the generated Zod response schemas for listing subscriptions, notifications and audit entries.
- `tests/support/contract.ts`: imported for its side effects (`@tests/contract`).
- `tests/support/setup-test-db.ts`: `setupTestDb`.
- `tests/support/journey-orders.ts`: `newShopper` and `placeOrder` generate the events.
- `src/modules/products/tests/factories.ts`: `createProduct` makes a test product with stock.
- `src/modules/tax-rules/tests/factories.ts`: `seedStartingRates`.
- `src/modules/webhooks/repository.ts`: the webhook subscription repository is used to read the stored record and check `failingSince`, which the API does not expose.
- `tests/support/api.ts`: listed as a neighbor, but this file takes its HTTP helpers from `@tests/http`.

## Notes
- The five-chain threshold alone does not disable the subscription. The test shows it still enabled after five failures within the same few hours.
- The clock is frozen, so the test moves time only through `advanceDate`.
- `autoDisabledAt` distinguishes an automatic disable from a manual pause.
