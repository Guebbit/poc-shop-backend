---
source: tests/integration/concurrency/payment-races.test.ts
source_sha256: 2affd3bf940089505556377621b911d86f35740feabea98b174dd78f94086441
context_sha256: 5dc359bcf30b02d38ee27cf05118ce86ed529d450443516499ea73100f8d26f1
generated_at: 2026-12-14T15:35:04.714523+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/concurrency/payment-races.test.ts

## Purpose
HTTP-level concurrency tests for money and stock across the `payments`, `orders` and `inventory` modules. They exercise the claim that settlement is written as conditional writes, so a payment delivered or confirmed more than once settles only once. Everything runs against one in-memory Mongo. "Once" is verified from counters, the ledger and the event bus, not from status codes.

## Key elements
- **Scenarios**, each a `describe` block:
  - **P1** races many confirms of one intent. It expects 200 or 409 responses, exactly one `PAYMENT_SUCCEEDED`, counters of `{ onHand: 10, reserved: 2, available: 8 }`, and the order `paid`.
  - **P2** redelivers the same webhook event in parallel. It expects every delivery to return 204, one settlement, and the payment `succeeded`.
  - **P3** mixes browser confirms (even indices) with webhooks that have distinct event ids (odd indices). The event claim therefore can't be what prevents double settlement, only the conditional writes can.
  - **P4** has `RACE_SIZE` buyers checking out against `floor(RACE_SIZE/2)` units. It expects exactly that many 201s, the rest 409 with code `CART_INSUFFICIENT_STOCK`, `reserved` equal to the units, and one order per success.
  - **P5** is described in the header as a customer cancelling while the payment settles. Its test body is beyond the part of the file shown here.
- `loggedInCustomer()` creates a verified customer with an address, logs in through `/account/login`, and returns the `Bearer` header. It uses a module-level counter to keep emails, usernames and addresses distinct.
- `orderAwaitingPayment(productId, quantity)` goes through the real cart, the `pickup` shipping method, checkout (`checkoutAs`) and `POST /payments`. It returns `{ bearer, orderId, paymentId }`, with stock reserved and nothing paid.
- `providerRefOf(paymentId)` reads the unpublished `providerRef` straight from `paymentModel`.
- `deliver(event)` posts a signed webhook to `/payments/webhook/fake`, using `signWebhookPayload` and `WEBHOOK_SIGNATURE_HEADER`.
- `countSucceededEvents()` registers an extra `onDomainEvent(PAYMENT_SUCCEEDED)` listener and returns a per-order counter.
- `settleEvents()` awaits `settleOutboxNudges()`, then runs one `relayOutbox()` pass, so outbox-delivered events are counted.
- `GOOD_METHOD = 'pm_card_visa'` is the payment method the fake provider settles as `succeeded`.

## Relationships
- **Test support:** `@tests/http` (`api`), `@tests/checkout-as`, `@tests/setup-test-db` and `@tests/race` (`raceN`, `RACE_SIZE`, `countStatus`, `expectNoServerErrors`) provide the HTTP client, checkout helper, DB setup and race harness. The users, addresses and products `tests/factories` modules seed data, and `countersOf` reads stock counters.
- **`scenarios/support/doubles/payments/fake.ts`:** `setFakeOutcome(providerRef, { status: 'succeeded' })` fixes what the fake provider reports back when a webhook is settled (P2, P3).
- **`payments` module:** the tests use `signWebhookPayload`, `WEBHOOK_SIGNATURE_HEADER` (providers), `PAYMENT_SUCCEEDED` (events) and `paymentModel`. `displayStatusOf` is imported from the module index. No test in the part of the file shown here uses it.
- **`orders/model`:** `orderModel` is used to assert order status and order counts.
- **`@kernel/events` and `@kernel/outbox`:** the events listener and the outbox relay used to count emissions.

## Notes
- `@modules/browser`'s `renderHtmlToPdf` is mocked with a stub. This avoids a real Chromium launch and failed-render logs from the placed-order email's invoice.
- `RACE_SIZE` comes from the `TEST_RACE_SIZE` setting named in the header comment.
- The header says P1–P4 contend on every run. P5's race window was never hit in 3 runs at `TEST_RACE_SIZE=20` with the fix reverted. Its bug is instead pinned deterministically in `src/modules/payments/tests/integration/service.test.ts`.
- A duplicate webhook must still return a 2xx, because a provider reads anything else as a request to retry.
- The event is written in the settlement's transaction and delivered by the outbox relay, so the tests must call `settleEvents()` before counting.
