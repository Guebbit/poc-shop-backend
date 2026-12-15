---
source: tests/support/ids.ts
source_sha256: 28372ab68003db0551cf91165f07d8f2d467bd97f969f6571cb94ac87eeb72ec
context_sha256: 4b23567c1de78b76506ff01a0fbcfd38e1e06e51c55f6cba5f85627543cc7f62
generated_at: 2026-12-14T16:01:35.608505+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/ids.ts

## Purpose
Shared test helper that provides a single constant for a syntactically valid but never-seeded ObjectId. Tests use it for "not found" cases without asserting the absence of a real document, which a nearby sibling test could accidentally create and collide with.

## Key elements
- `MISSING_ID`: a 24-character string of all `f`s (`'f'.repeat(24)`). It is a valid ObjectId shape, and the all-`f` pattern reads as obviously fake, unlike a hex string that could pass for a real example id.

## Relationships
The file has no imports. It is consumed by contract and integration tests across modules, as listed in the dependency graph:
- Contract tests for account, addresses, cart, delivery, inventory (including availability), invoicing, locales and notes.
- Integration tests for account self-service, cart service, delivery release-date impact, inventory live availability, and notes capabilities and service.

## Notes
- Intended for `findById`, `removeById` and route-param lookups that should miss.
- No fixture should ever seed this id. Seeding it would break the "not found" guarantee.
