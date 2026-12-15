---
source: src/modules/payments/providers/errors.ts
source_sha256: c99d0bb0c36a733f02d06d348ef8bcadcef04548ffbd94caeaed6c22290a9a56
context_sha256: bb71beac34ddf0db63684da5b8a52e717308ab9d2ffb13cf1e49b4af12eb1456
generated_at: 2026-12-15T06:25:45.828984+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/providers/errors.ts

## Purpose
Defines the error types of the payment provider port. They live apart from `index.ts` so an implementation (a real adapter or the fake double) can throw them without importing the port interface file, which pulls in the config and the registry the implementation is registered in.

## Key elements
- **`PaymentInFlightError`** (extends `Error`): a provider's refusal to cancel because the intent has already succeeded or is still mid-flight. Only a refund could move the money back. It is thrown by `PaymentProvider.cancel` and nowhere else in the port. The constructor takes `message`, which is the provider's description of the intent's state. `name` is `'PaymentInFlightError'`.
- **`PaymentProviderError`** (extends `Error`): a provider's refusal of a refund, with the reason already classified. It has a `readonly code: RefundFailureReason`, the closed reason staff see, plus the provider's own `message`. `name` is `'PaymentProviderError'`.

## Relationships
- Imports the `RefundFailureReason` type from `@types` (`src/types/index.ts`).
- The neighbor files are the likely consumers: the services (`intent.ts`, `offline.ts`, `refunds.ts`), the fake double (`scenarios/support/doubles/payments/fake.ts`) and the tests that cover them. Their contents aren't visible here, so this page doesn't describe how each one uses these errors.

## Notes
- An adapter maps its own error vocabulary onto `RefundFailureReason` and throws `PaymentProviderError`. Anything else an adapter throws is stored as `unknown`.
- The `PaymentProviderError` message is the provider's own wording. It goes to the log and never to the wire.
