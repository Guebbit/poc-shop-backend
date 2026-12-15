---
source: src/modules/returns/tests/spec-world.ts
source_sha256: 0ef063036863b18d5eeafcbd83667a75949ef94372691afbbabda774c4ae4720
context_sha256: 8304301ff803c54ae4592d41844ec97014e0eb9ba6bb1b404a5f790b9823742e
generated_at: 2026-12-14T14:07:56.226939+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/spec-world.ts

## Purpose
Declares what the `returns` module contributes to the shared "spec world" used by the sweeps (generic test runs over the API). It seeds a return that the sweep's account opened on a delivered order of its own. No path names the return, because a path naming a return would reach real rows and require generated request bodies to carry state they cannot.

## Key elements
- `specWorld: SpecWorldContribution`: the module's only export.
  - `key: 'returnId'`: the name under which the seeded id is exposed to the sweep.
  - `seed(owner)`: builds the fixture and returns the new return's id as a string. It:
    1. Creates a product priced `'20.00'`.
    2. Creates an order for `owner` with one item, in `OrderStatus.processing`.
    3. Moves the order to `'delivered'` with `carryOrderTo`.
    4. Calls `returnService.createReturn` with reason `'withdrawal'`, acting as a customer (`asCustomer`, `callerContextAs('customer', userId)`).
    5. Throws `'spec-world: the return was refused'` if the service result is not `success`.
  - `personalData: 'returns'`: a marker string for this module's personal data. The file does not show how the shared spec-world consumes it.

## Relationships
- `tests/support/spec-world.ts`: supplies the `SpecWorldContribution` type this file implements.
- `tests/support/callers.ts`: supplies `callerContextAs` and `asCustomer`, which make the customer identity and caller context for the service call.
- `src/modules/products/tests/factories.ts`: `createProduct`.
- `src/modules/orders/tests/factories.ts`: `createOrder` and `toOrderItem`.
- `src/modules/delivery/tests/factories.ts`: `carryOrderTo`, which advances the order to delivered so the return is accepted.
- `src/types/index.ts`: `OrderStatus` enum.
- `src/modules/returns/services/index.ts`: exports `returnService`, whose `createReturn` is called to create the return through the real service rather than a direct DB insert.

## Notes
- The return is created through the real service, so the delivered-order precondition must hold or the seed throws.
- The module header points to `docs/understand/modules-template.md#what-to-clean-up-by-hand`, which suggests this file is among the things to clean up by hand when the module is removed.
