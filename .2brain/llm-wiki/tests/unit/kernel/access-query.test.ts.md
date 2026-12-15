---
source: tests/unit/kernel/access-query.test.ts
source_sha256: a494f3105fcb41f7de374a106b0ac002a92d46c58e78bc25d73415a66032d3a8
context_sha256: de942e6f46e74e2722b5d3b1f9b52f80178f3e9add96140fce393c841de442ac
generated_at: 2026-12-14T16:32:12.811710+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/access-query.test.ts

## Purpose
Unit tests for `accessibleFilter`, `accessibleFilterFor` and `hasAnonymousReadScope` from `@kernel/access/query`. These functions compile access rules into the filter a collection is read with. The tests assert two properties: an unrestricted role narrows nothing (`{}`), and a caller with no matching rule gets a filter that matches nothing (fails closed) instead of no filter at all.

## Key elements
- **`describe('accessibleFilter')`**: covers these cases:
  - Admin and manager get `{}` for reads and for writes on `Product`.
  - A customer reading `Product` gets `{ active: true, deletedAt: null }`.
  - Owner-scope reads of `Order` become `{ userId: ObjectId(...), deletedAt: null }`. The id must be a `Types.ObjectId`, not a string.
  - The platform operator is treated as an ordinary customer for `Order`, and has no rule for `Shipment`.
  - A guest (`undefined` caller) can read `Product` as `{ active: true, deletedAt: null }`, but gets the match-nothing filter for `Order`.
  - A customer's `update` on `Product` gets the match-nothing filter.
  - The `tenantId` discriminator never appears in the compiled filter.
- **`describe('accessibleFilterFor')`**: compiles from an already-resolved `Caller`. A bare admin key gives `{}`. A `callerAs('customer')` caller matches `accessibleFilter(asCustomer(), ...)`. An `undefined` caller matches the guest result.
- **`productScope` / `orderScope`**: small wrappers around `accessibleFilter(context, 'Product' | 'Order')`. They have the shape `hasAnonymousReadScope` expects.
- **`describe('hasAnonymousReadScope')`**: covers these cases:
  - Anonymous vs anonymous is `true`.
  - A customer on `Product` is `true`, because they read the same filter as a guest.
  - An admin on `Product` is `false`, because the filter is wider.
  - A customer on `Order` is `false`, because the filter differs from the guest's without being a superset or subset.

## Relationships
- **`src/kernel/access/query.ts`**: the module under test. It supplies `accessibleFilter`, `accessibleFilterFor` and `hasAnonymousReadScope`.
- **`tests/support/callers.ts`**: supplies the caller fixtures `asCustomer`, `asManager`, `asAdmin`, `asOperator` and `callerAs`. The `as*` helpers take an optional user id.

## Notes
- The match-nothing filter is `{ $expr: { $eq: [0, 1] } }`. A comment attributes it to CASL's `EMPTY_RESULT_QUERY`.
- The file header declares `// requires-module: products, orders`.
- A comment says the model is tenant-aware, but these collections have no tenant field in this deployment. Compiling `tenantId` into the query would lock everyone out.
- The `hasAnonymousReadScope` tests rely on the `accessibleFilter` results proven earlier in the file. They test the comparison, not each role's rules.
- A comment says `hasAnonymousReadScope` is used by an HTTP cache middleware to decide whether a caller can share the guest cache entry.
