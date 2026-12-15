---
source: src/modules/cart/tests/unit/checkout-audience.test.ts
source_sha256: 34038b8522cccbc5bcbe9306ffb533554095b9520fdb72fc2f05c5565aacc930
context_sha256: e7c56519d8a1193d950844349e69222c8a622e7337dae1d71f844a5bc20db1ae
generated_at: 2026-12-14T12:27:01.182208+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/unit/checkout-audience.test.ts

## Purpose
A unit test confirming that the `checkout:Cart` permission is tied to the customer audience. Only a proven (verified) address may start a checkout. The test lives in the cart module, not in the kernel's audience tests. A deployment without a cart still has both audiences, so the kernel tests must not depend on this rule.

## Key elements
- `describe('the checkout rule')`: the single test suite.
- `it('lets only a proven address spend a basket')`: asserts that `callerAs('customer').permissions` contains `checkout:Cart`, and that `callerAs('unverified').permissions` does not.

## Relationships
- Imports `callerAs` from `@tests/callers`, which the neighbor `tests/support/callers.ts` appears to provide. The test uses it to build callers for the `customer` and `unverified` audiences and reads their `permissions`.

## Notes
- Only the permission lists are checked. The test doesn't run a checkout.
- The module doc comment says the cart module owns this assertion so the kernel audience tests stay independent of it.
