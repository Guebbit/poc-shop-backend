---
source: src/modules/payments/providers/errors.ts
source_sha256: c99d0bb0c36a733f02d06d348ef8bcadcef04548ffbd94caeaed6c22290a9a56
context_sha256: ea39c1004ffc8a207d41cf240f568d68378f3b5103560aa0bb54c780a8bd31f6
generated_at: 2026-12-19T11:55:07.374123+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/providers/errors.ts

## Purpose
Defines the error types of the payment provider port. They live apart from `index.ts` so an implementation (a real adapter or the fake double) can throw them without importing the port interface file. That file pulls in the config and the registry the implementation is registered in.

## Key elements
- **`PaymentInFlightError`** (extends `Error`): a provider's refusal to cancel because the intent already succeeded or is still mid-flight. Only a refund could move that money back. It is thrown by `PaymentProvider.cancel` and nowhere else in the port. The constructor takes a `message` with the provider's description of the intent's state. `name` is `'PaymentInFlightError'`.
- **`PaymentProviderError`** (extends `Error`): a provider's refusal of a refund, with the reason already classified. It has a `readonly code: RefundFailureReason`, the closed reason staff see, and a `message` with the provider's own wording. `name` is `'PaymentProviderError'`.

## Relationships
- Imports the type `RefundFailureReason` from `@types` (`src/types/index.ts`).
- `src/modules/payments/providers/index.ts` is the port interface file. Its `cancel` is the documented source of `PaymentInFlightError`.
- Adapters map their own error vocabulary onto `RefundFailureReason` and throw `PaymentProviderError`. The fake double (`scenarios/support/doubles/payments/fake.ts`) is the kind of implementation this split is meant to serve.
- The intent, offline and refunds services, the refunds and timeline integration tests, and `tests/unit/scenarios/payments-fake.test.ts` are graph neighbors. The file content shows no code in them, so how each uses these errors isn't visible here.

## Notes
- An adapter should throw `PaymentProviderError` only for classified refund refusals. Any other error an adapter throws is stored as `unknown`.
- The `PaymentProviderError` message goes to the log, never the wire. Only the classified `code` is meant to be user-facing.
