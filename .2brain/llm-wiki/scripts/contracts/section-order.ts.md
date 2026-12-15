---
source: scripts/contracts/section-order.ts
source_sha256: 375f99e6559199c9a8c54682886c360e86c89f545398958600a2aceecda133f5
context_sha256: 7a7eaefed16c03fc27c6c5c8e45f49f8a860e0ddb3c7906a64d25ec26e83dd40
generated_at: 2026-12-14T10:20:23.848389+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/section-order.ts

## Purpose
Pure helper that decides the order in which a bundle lists its per-module sections. Keeping sections in their historical positions keeps diffs small for the bundle, its PHP twin, and the frontend. The order a bundler supplies is only a preference, not a registry, so nothing has to be kept in sync by hand.

## Key elements
- `orderSections(preferred, present)`: returns a `string[]`.
  - It first takes the entries of `preferred` that also appear in `present`, in `preferred` order.
  - It then appends every `present` entry that is not in `preferred`, sorted alphabetically (`toSorted()`).
  - Entries in `preferred` that are not in `present` (deleted modules, or modules not in the tier) are dropped silently.

## Relationships
- Neighbors `asyncapi-bundles.ts`, `asyncapi-section-fragments.ts` and `authorization-assembly.ts` sit in the same `scripts/contracts` directory and are the likely callers. The file's doc comment says "each bundler passes" a preferred list, but the file does not import or name any of them, so check those files to confirm which ones call it.
- `tests/unit/scripts/contracts/section-order.test.ts` tests it. The function is kept pure so the test can walk it directly.

## Notes
- Both inputs are `readonly string[]` and the function does not mutate them.
- Neither input is deduplicated. The output contains only items from `present`, and any duplicates there are kept.
- Membership checks use `includes`, so the cost is O(n·m). That is fine for a small list of modules.
