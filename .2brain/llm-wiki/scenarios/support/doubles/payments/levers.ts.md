---
source: scenarios/support/doubles/payments/levers.ts
source_sha256: 974a0e1c70e58520e65b40585bfebd95c7030fc25eb74d721f6a5a2ab2cae555
context_sha256: 148ce95c9109a08e126e75ce4e5af5f62d38776d5e6f8dfeab106c19ca31b6fe
generated_at: 2026-12-14T10:09:21.598729+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/doubles/payments/levers.ts

## Purpose
Defines the payments "levers" for the demo profile: two test-only HTTP endpoints that steer the fake payment provider (PSP). `POST /__test/payments/refund-failure` makes the fake refuse an order's refunds (or stop refusing). `POST /__test/payments/dispute` has the buyer's bank dispute an order's payment, or move an existing dispute along. It sits beside `./fake` because `payments` is a `tier:shop` module and the core tiers have no such folder. The module header says a generated levers file is rebuilt from the folders that remain, so the demo control surface (`scenarios/support/demo.ts`) never names a module.

## Key elements
- `installLever(app)` — the only export. Mounts both routes. The doc comment says `installModuleLevers` calls it, from `installDemo`.
- `REFUND_FAILURE_BODY` — zod schema. `orderId` must be an ObjectId string. `reason` is a `RefundFailureReason` or `null`, where `null` lets refunds through again.
- `DISPUTE_BODY` — zod schema. Only `orderId` is required. Defaults: `disputeId` `dp_demo`, `kind` `chargeback`, `status` `needs_response`, `reason` `fraudulent`, `evidenceInDays` 14. `amount` is optional. Repeating a `disputeId` addresses the same dispute, so sending a new `status` moves it along.
- `paymentOf(orderId)` — reads the payment straight from the `payments` collection through `connection`. The wire shape hides `providerRef`, and only the levers need it.
- `providerRefOf(orderId)` — the provider's id for an order's payment, taken from `paymentOf`.
- `installDisputeLever(app)` — validates the body and looks up the payment. It then stores the dispute in the fake with `setFakeDispute`, signs it with `signFakeDelivery`, and delivers it through the payments service's webhook door (`receiveWebhook('fake', …)`). It responds 204.
- The refund-failure handler (inside `installLever`) — looks up the `providerRef` and calls `setFakeRefundFailure`. It passes `undefined` when `reason` is `null`, which is how the double clears a failure. It responds 204.

## Relationships
- `./fake` supplies `setFakeDispute`, `setFakeRefundFailure` and `signFakeDelivery`. `tests/unit/scenarios/payments-fake.test.ts` and `tests/integration/journeys/the-provider-disagrees.test.ts` are likely consumers of the levers, though this file doesn't show it.
- `@modules/payments` supplies `paymentService`, whose `receiveWebhook` is the real webhook entry point that the dispute lever drives.
- `@types` supplies the enums `DisputeKind`, `DisputeReason`, `DisputeStatus` and `RefundFailureReason`, which feed the zod schemas.
- `@infrastructure/persistence/create-repository` supplies `isObjectIdString`. `@infrastructure/runtime/database` supplies `connection`. `@infrastructure/http/response` supplies `rejectResponse`. `@infrastructure/adapters/logger` supplies `logger`.
- `@domain-primitives/time` supplies `DAY_MS`, used to compute `evidenceDueBy`.

## Notes
- The dispute lever signs its delivery and sends it through `receiveWebhook`, so it gets no shortcut past the signature check.
- Both routes respond 400 on a bad body (with the prettified zod error), 404 if the order has no payment with a `providerRef`, and 500 on any other failure, which is logged. The dispute route also returns 404 when the payment has no `currency`.
- Dispute amount defaults to the payment's own `amount` (stringified). Otherwise it is `amount.toFixed(2)`.
- `fundsWithdrawn` is true only for a `chargeback` whose status is not `won`.
- `evidenceDueBy` is now plus `evidenceInDays`, and `observedAt` is the current time, both as ISO strings.
- The error handlers carry `Stryker disable` comments, so mutation testing skips the logging lines.
