---
source: scenarios/shop.ts
source_sha256: 60d499828c44cef6cbf33c363d4c2849ed8663c723303c266c4b6da40aefa104
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-15T05:53:31.149580+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/shop.ts

## Purpose
Declares the demo account ids owned by the shop module. Keeping them in a module-owned file means a build without the shop includes none of these ids. The account definitions themselves are not in this file.

## Key elements
- `personaIds`: an exported object that maps persona names to account ids. It currently has one entry, `warehouse`, with the id `'65df1a2b3c4d5e6f7a8b9c21'`.

## Relationships
This file has no graph neighbors: it has no imports, and nothing in the dependency graph imports it.

## Notes
- The file only holds ids. Its doc comment says the account data comes from `src/modules/shop/personas.yaml` through `shared/scenarios/personas.generated.yaml`, so the ids here have to stay consistent with that data.
- The doc comment says `scenarios/accounts.ts` adds these ids to `SEED_IDS`. The dependency graph does not show that link.
- The doc comment points to `docs/modules/users.md#the-named-accounts` for background.
