---
source: scenarios/shop.ts
generated_at: 2026-12-14T10:07:50.987628+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/shop.ts

## Purpose
Declares the shop module's demo account ids. The ids live in the module itself, so a build without the shop includes none of them.

## Key elements
- `personaIds`: exported object mapping persona names to account ids. It currently has one entry, `warehouse`, with the id `'65df1a2b3c4d5e6f7a8b9c21'`.

## Relationships
No graph neighbors are listed, and the file has no imports. Its doc comments mention other files, but these are references only, not dependency-graph links:
- `scenarios/accounts.ts` is described as adding these ids to `SEED_IDS`.
- The account itself is described as coming from `src/modules/shop/personas.yaml` through `shared/scenarios/personas.generated.yaml`.
- `docs/modules/users.md#the-named-accounts` is cited as further documentation.

## Notes
- This file holds only the ids. The account data is defined in the YAML, so the ids here need to match the persona declared there.
