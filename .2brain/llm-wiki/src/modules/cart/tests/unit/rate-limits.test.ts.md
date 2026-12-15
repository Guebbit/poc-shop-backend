---
source: src/modules/cart/tests/unit/rate-limits.test.ts
source_sha256: 55a24e427aae2e1ad7fd8814bf4e4a8c85c531292578a960bdb5b4850d23032c
context_sha256: 542eacdf5e5770c31b0a6f099931450ab588e2cc3e3ca692961ff6f8d2b14ca1
generated_at: 2026-12-14T12:27:43.866034+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/unit/rate-limits.test.ts

## Purpose
Unit test that pins down a policy of the cart module's rate limits. The `checkout` and `cart-merge` budgets must count every request, whatever status it answered. A refused checkout (409) has still read the basket and stock, and a merge's cost is the request itself, not its outcome.

## Key elements
- `describe.each(['checkout', 'cart-merge'])`: runs the same test for each budget namespace.
- Test `counts every request, whatever it answered`: fetches the budget with `budgetIn(cartRateLimits, namespace)`. It asserts, with `toBeUndefined()`, that the budget's `skipSuccessfulRequests` and `skip` options are both unset.

## Relationships
- `src/modules/cart/rate-limits.ts`: supplies `cartRateLimits`, the configuration under test.
- `tests/support/rate-limit-budgets.ts`: supplies `budgetIn`, which looks up a namespace's budget in `cartRateLimits`. It is imported through the `@tests/rate-limit-budgets` alias.

## Notes
- The test only checks that the options are absent. It does not run any requests.
- Whether a budget with neither option set really counts requests is `express-rate-limit`'s own behaviour. That is covered once in `tests/unit/infrastructure/http/middlewares/rate-limit-build.test.ts`, not here.
