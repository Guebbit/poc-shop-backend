---
source: src/modules/wishlist/probes.ts
source_sha256: ca58feabbb83cdb19c01f45a0b1e5c3a8357174b480c9115ffe2777f97d7d4b4
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T15:04:50.006979+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/probes.ts

## Purpose
Defines the wishlist module's "probes": HTTP requests that the API contract cannot describe, typically requests that should be refused (mostly with a 404). Each probe carries a `why` explaining the behavior it pins down. The module header says `scripts/contracts/client-collections-bundle.ts` owns what a probe is for, where probes are emitted, and which `{{seedToken}}` values they may use.

## Key elements
- `probes: Probe[]` is the only export. The `Probe` type comes from `@guebbit/openapi-runnable-collections`. All four probes use `auth: 'bearer'`.
  - **Save a product the storefront will not show:** `POST /wishlist/items` with `productId: '{{seedInactiveProductId}}'`. It checks the visibility gate on the way in. A hidden product has a well-formed id, so the contract can describe the 404 but not a request that earns one.
  - **Move a product that was never saved:** `POST /wishlist/items/{{seedSoftDeletedProductId}}/move-to-cart`. It expects a 404 rather than a silent success, which would report a cart write that never happened.
  - **Unsave a product that was never saved:** `DELETE /wishlist/items/000000000000000000000000`. It is the delete-side counterpart of the move probe.
  - **An id no ObjectId can be built from:** `DELETE /wishlist/items/not-an-object-id`. It expects 404, the same as an absent id.

## Relationships
No graph neighbors. The only external reference is the `Probe` type imported from `@guebbit/openapi-runnable-collections`.

## Notes
- Seed tokens in use are `{{seedInactiveProductId}}` and `{{seedSoftDeletedProductId}}`. They are resolved outside this file.
- The move and unsave probes are kept separate on purpose. Removal decides from the repository's filter matching nothing, while the move decides from reading the list first, so the two share no code path.
- The malformed-id probe exists because `Id` is a plain string in the contract (a backend may use ULIDs). The Mongo-shaped ObjectId check lives in the controller, which refuses an unbuildable path id as it would an id that names nothing.
