---
source: src/modules/products/tests/integration/api-key-reads.test.ts
source_sha256: 10d4667d66322e59d83d97cb5a0263a90850985a5036051af2c0111884b0ea6f
context_sha256: 9e783b1d65a439eef68b7691f9cdaf3252191955b5817c70f2edf82783c76134
generated_at: 2026-12-14T13:55:29.964953+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/api-key-reads.test.ts

## Purpose
Integration tests showing that an `sk_...` API key is treated like a session on product reads. `callerScope` operates on `request.caller`, which both sessions and keys resolve to. A key holding `display:Product` therefore sees drafts and soft-deleted rows. A key without it sees only the published catalogue that a guest sees.

## Key elements
- `bearerOf(secret)`: builds the `Bearer <secret>` `Authorization` header value.
- `titlesAt(secret)`: calls `GET /products` with a key and returns the sorted item titles from `body.items`.
- `describe('GET /products/:id with an api key')`:
  - A key with `display:Product` gets 200 for a soft-deleted product.
  - A key with only `read:User` gets 404 for a soft-deleted product.
  - A key with only `read:User` still gets 200 for a published product.
- `describe('GET /products/:id: translations follow read:Translation')`:
  - A key with `read:Translation` gets `source` and `translations`. A guest gets neither.
  - A key's request does not seed the guest's cached answer.
  - A key with `read:Translation` gets a `private` `cache-control` header, so it is not on the guest scope.
- `describe('GET /products with an api key')`:
  - A key with `display:Product` lists drafts and live products.
  - A key without it lists only published products.
- `describe('the cache scope of a key caller')`: checks `hasAnonymousReadScope(productService.callerScope, caller)`. It returns false for `callerAs('admin')` and true for `callerAs('customer')`.

## Relationships
- `@tests/http` (`tests/support/http.ts`) supplies `api()`, the HTTP client used for every request.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`) supplies `setupTestDb()`, called at module level for DB setup.
- `@tests/credentials` (`tests/support/credentials.ts`) supplies `credentialHolding(permissions)`, which returns a key secret holding the given permissions.
- `@tests/callers` (`tests/support/callers.ts`) supplies `callerAs(role)` for the cache-scope tests.
- `@modules/products/tests/factories` supplies `createProduct`, which seeds products with `title`, `active` and `deletedAt`.
- `src/modules/products/services/index.ts` supplies `productService`, whose `callerScope` is under test.
- `src/kernel/access/query.ts` supplies `hasAnonymousReadScope`, used to check whether the cache middleware would share the guest's entry.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.

## Notes
- The key-versus-guest cache tests guard against a wider key answer being stored under the guest's cache entry. The cache middleware shares the guest entry only when the scope is the guest scope.
- Because a `read:Translation` key reads the same rows as a guest, only the field-level check keeps `source` and `translations` out of the guest's cached response.
