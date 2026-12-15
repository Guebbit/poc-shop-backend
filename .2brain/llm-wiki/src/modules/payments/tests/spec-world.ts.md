---
source: src/modules/payments/tests/spec-world.ts
source_sha256: 5873a20124160cf695b8a74a22419e83e932408397c196383dd091db596cfb31
context_sha256: 0ca913a81f3722f82195fb2077d11ec4b094cb919cdb9c5aff89cb09b0e0395c
generated_at: 2026-12-14T13:47:25.839558+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/spec-world.ts

## Purpose
Declares what the `payments` module contributes to the shared "spec world" used by the sweeps (generic tests). It seeds a card payment that the seeded order's buyer has opened, so the `{paymentId}` parameter and every `/payments/...` path can be exercised. The file's header points to `docs/understand/modules-template.md#what-to-clean-up-by-hand`, which covers removing the module.

## Key elements
- `specWorld` (exported, typed `SpecWorldContribution`): the module's single contribution, with these fields:
  - `key: 'paymentId'`: the world value this module provides.
  - `needs: ['orderId']`: depends on the world's order being seeded first.
  - `seed(owner, world)`: calls `paymentService.createIntent(world.orderId, asCustomer(String(owner._id)))`. If the result is not `success`, it throws `spec-world: the payment intent was refused`. Otherwise it resolves to `intent.data.id`.
  - `parameters: ['paymentId']`: the path parameter name the seeded value fills.
  - `pathPrefixes: [/^\/payments\//]`: paths this contribution covers.
  - `personalData: 'payments'`: tags the contribution with the `'payments'` personal-data label.

## Relationships
- `src/modules/payments/services/index.ts`: supplies `paymentService`, whose `createIntent` creates the payment.
- `tests/support/spec-world.ts`: supplies the `SpecWorldContribution` type (imported as `@tests/spec-world`) that this file implements.
- `tests/support/callers.ts`: supplies `asCustomer` (imported as `@tests/callers`), which makes the owner the acting caller for `createIntent`.

## Notes
- The intent is deliberately left unconfirmed, so confirming and syncing it do something.
- The payment is created as the order's buyer (`owner`), not as an admin or other actor.
- A refused intent fails the seed loudly instead of returning an undefined id.
