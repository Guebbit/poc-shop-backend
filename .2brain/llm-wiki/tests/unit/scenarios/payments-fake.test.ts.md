---
source: tests/unit/scenarios/payments-fake.test.ts
source_sha256: 678fef274dd86c898bf5ec986e900a6abe8815c8254e1f084d3eeba4f6b881bc
context_sha256: b1c0fe53128ee42f017cfa7940226b61ea0761718bb0cd138452431b4a1adb3f
generated_at: 2026-12-14T16:35:42.866609+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/payments-fake.test.ts

## Purpose
Unit tests for the fake PSP's outcome logic (`scenarios/support/doubles/payments/fake.ts`), a test double that never ships. The tests use no mocks and no database. The port contract and the webhook-signature discipline shared by all real providers are tested elsewhere, in the payments module's `providers.test.ts`.

## Key elements
- **Fixtures**: `charge` (1000.00 EUR), `metadata` (`order-1` / `payment-1`), `keyed(key, createdAt?)` (builds the third `refund` argument: idempotency key, record id, creation date), and `signed(body)` (builds the signature header for a delivery).
- **`prepare` tests**: the reference and client secret are derived from the payment, so re-preparing returns the same intent. Different payments get different references. The client secret is not the reference.
- **`confirm` tests**: `FAKE_DECLINE_METHOD` gives `declined`. `pm_card_authentication_required` gives `requires_action`. `pm_card_processing` gives `processing`. Any other method gives `succeeded`. Re-confirming an already succeeded intent stays `succeeded`. Only the last four digits of a card are reported (`pm_test_1881` gives `1881`).
- **`retrieve` tests**: returns the state a confirmed intent will settle to, so a `requires_action` intent retrieves as `succeeded`. A declined intent stays declined. An outcome set with `setFakeOutcome` is returned even if nobody confirmed the intent. An unknown reference returns `open`.
- **`refund` tests**:
  - Refunds succeed by default, with a ref like `re_fake_<key suffix>`.
  - The same idempotency key returns the same result.
  - A partial refund leaves the intent `succeeded`.
  - A retry with the same key works once `setFakeRefundFailure(..., undefined)` clears the failure lever.
  - Stripe-style idempotency: a definite refusal (`declined`) is replayed for the same key even after the lever is cleared.
  - `ageFakeRefundKeys` makes a key expire after a day, so the same key then creates a new refund.
  - A record older than a day adopts the refund the key already made.
  - `setFakeRefundTimeout` runs the refund but rejects with `provider_unavailable`. The same key later replays the refund that ran.
- **`cancel` tests**: cancelling a never-confirmed intent resolves. A second cancel resolves too. A declined attempt can be cancelled. An intent that already succeeded rejects with `PaymentInFlightError`.
- **`parseWebhook` tests**: a signed delivery parses into a thin `{ id, providerRef }` with no state, since state is `retrieve`'s job. An unsigned or zero-signature delivery rejects with `WebhookRejected`. An event with no `providerRef` is accepted with `providerRef: undefined`.

## Relationships
- **`scenarios/support/doubles/payments/fake.ts`**: the subject under test. The tests import `fakePaymentProvider`, `FAKE_DECLINE_METHOD`, `FAKE_SUCCESS_METHOD`, and the lever functions `setFakeOutcome`, `setFakeRefundFailure`, `setFakeRefundTimeout`, `ageFakeRefundKeys`. They also import `setFakeReceipt`, `setFakeDispute`, `fakeDisputeOf`, and `signFakeDelivery`, which are not used in the visible portion of the file.
- **`@modules/payments/providers`** (`src/modules/payments/providers/index.ts`): supplies `PaymentInFlightError`, `WebhookRejected`, `signWebhookPayload`, and `WEBHOOK_SIGNATURE_HEADER`. These are used to assert error types and to sign webhook bodies. The graph neighbors `errors.ts` and `webhook-signature.ts` are presumably where these are defined and re-exported from `index.ts`, but the test imports only from the index.
- **`scenarios/support/doubles/payments/levers.ts`**: no import is visible in this file. It is a graph neighbor, likely the lever state behind the `setFake*` functions.

## Notes
- Each test uses its own `fake_pi_*` reference, so tests do not share state through the fake's in-memory store.
- The `retrieve` "unknown intent returns `open`" test documents why: `open` moves no money and asks nothing of the hold. That is the right answer for a reference that was never confirmed, or one seen after a process restart or by a second worker.
- The 24-hour idempotency window is simulated with `ageFakeRefundKeys(25 * 60 * 60_000)` rather than fake timers.
