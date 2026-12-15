---
source: tests/unit/kernel/access-query-core.test.ts
source_sha256: b731846df2f7d32b9c4c9ba1d0954ca9b51618ef73c759a72c750e5db22e286e
context_sha256: de942e6f46e74e2722b5d3b1f9b52f80178f3e9add96140fce393c841de442ac
generated_at: 2026-12-14T16:31:58.715722+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/access-query-core.test.ts

## Purpose
Unit tests for `accessibleFilter`, `accessibleFilterFor` and `hasAnonymousReadScope` using core subjects (`Note`, `User`-style rows) instead of shop subjects. It is the "twin" of `access-query.test.ts`: it proves the same branches so coverage survives when the shop modules are stripped out. The file is tagged `// requires-module: notes`.

## Key elements
- **`describe('accessibleFilter on core subjects')`** covers these cases:
  - An admin reading gets `{}`. This is deliberately not `undefined`, so "no conditions" and "no rules" stay distinguishable.
  - A manager with owner scope gets `{ userId: new Types.ObjectId(OWNER) }`. The id must be an `ObjectId`, because a string would silently match nothing.
  - A caller with no rule for the subject (a customer), an anonymous caller, and the platform operator each get the fail-closed filter `{ $expr: { $eq: [0, 1] } }`.
  - The tenant discriminator (`tenantId`) is absent from a conditioned filter.
  - Write actions (e.g. `'admin'`) resolve from the same rules as reads.
- **`describe('accessibleFilterFor on core subjects')`** covers these cases:
  - A caller holding a bare key (`callerAs('admin')`) compiles to `{}`.
  - A caller gives the same filter as the equivalent session (`asCustomer()`).
  - An `undefined` caller behaves as a guest.
- **`noteScope` / `ownRows`** are helper scope functions with the signature `hasAnonymousReadScope` expects. `noteScope` uses the `'display'` action and `ownRows` uses the default read action.
- **`describe('hasAnonymousReadScope on core subjects')`** covers these cases:
  - Anonymous compared with itself gives true.
  - A customer gives true, because both resolve to "nothing".
  - An admin gives false.
  - A manager with `ownRows` gives false. The filter differs from the guest's and is not a superset of it.
- **`OWNER`** is a fixed 24-hex id string used as the caller's owner id.

## Relationships
- Imports `accessibleFilter`, `accessibleFilterFor` and `hasAnonymousReadScope` from `@kernel/access/query`, which is the code under test.
- Imports the caller builders `asAdmin`, `asCustomer`, `asManager`, `asOperator` and `callerAs` from `tests/support/callers.ts` to build sessions and callers for each role.

## Notes
- Mirrors the shop-based `access-query.test.ts`, which keeps the catalogue and order cases. This file only uses `Note` subjects.
- The tenant test uses a conditioned (manager) filter on purpose. An admin's `{}` could never fail a `tenantId` check.
