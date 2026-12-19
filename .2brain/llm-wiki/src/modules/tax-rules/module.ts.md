---
source: src/modules/tax-rules/module.ts
source_sha256: b9af96e4fbfd7c1a0b150b4941817aa23d5ba532d71213384e1d141d7eab3167
context_sha256: 4a53f6cd76684cae9ccbed65a16607935504a56ad645b1bbe5322d786ae15f39
generated_at: 2026-12-19T12:18:42.498051+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/module.ts

## Purpose
Declares the `tax-rules` module's manifest for the application kernel. The manifest lists what the module asks the app to do for it: mount an admin router, declare its personal-data stance, and point to its locale files. Per the header comment, the module covers dated, add-only VAT entries (rates, exemption reasons, country settings) that an admin lists and adds, plus two reads that the rest of the app asks for. It reaches no other module's data.

## Key elements
- **Default export**: an object that `satisfies AppModule`, so the kernel's type checks it. It has these fields:
  - `name: 'tax-rules'`
  - `mounts`: a single entry that mounts `router` (imported from `./routes`) at `basePath: '/tax-rules'`. The doc comment says it is guarded by the TaxRule permissions.
  - `personalData: 'none'`: entries store `createdBy` only as a user id, kept as an audit fact. They hold no name, address or other personal field.
  - `locales`: the `locales` directory next to this file, built with `path.join(__dirname, 'locales')`.

## Relationships
- `src/kernel/registry.ts`: this file imports the `AppModule` type from it (as `@kernel/registry`) and must conform to it.
- `src/modules/tax-rules/routes.ts`: this file imports `router` from it and mounts it at `/tax-rules`.
- `src/modules/shop-tasks/module.ts` and `src/modules/stats/module.ts`: they are neighbors in the graph. This file shows no direct import or interaction with either. They likely sit alongside it as sibling module manifests.

## Notes
- Each optional capability is one manifest entry plus its own files, and each can be deleted alone (module template convention).
- The header points to `docs/understand/modules.md#the-module-template` and `docs/modules/tax-rules.md#its-neighbourhood` for more detail.
