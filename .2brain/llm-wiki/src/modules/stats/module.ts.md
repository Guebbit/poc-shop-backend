---
source: src/modules/stats/module.ts
source_sha256: c6fd909a4d80514ee8069adc0226ff08441132d8eec9de33795c98d691fae651
context_sha256: 4cff72841e2105eabc68f8a687aee84562a4b6817c3ea7cdf8263b159b40d4a5
generated_at: 2026-12-14T14:18:30.567054+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stats/module.ts

## Purpose
Manifest entry for the `stats` module, which provides the sales numbers behind the staff dashboard. Nothing is stored or precomputed: figures are composed on read from other modules. This file declares the module to the kernel registry and mounts its routes.

## Key elements
- **Default export** – an `AppModule` object (checked with `satisfies AppModule`) with:
  - `name: 'stats'`
  - `mounts`: a single mount at `basePath: '/stats'` using `router` from `./routes`
  - `personalData: []`: declares no personal data, since every figure is an aggregate and customers are counted by id
  - `locales`: the `locales` directory next to this file (`path.join(__dirname, 'locales')`)

## Relationships
- **`src/kernel/registry.ts`**: supplies the `AppModule` type that the manifest must satisfy.
- **`src/modules/stats/routes.ts`**: supplies the `router` mounted at `/stats`.
- **`invoicing`, `orders`, `payments`, `returns`**: per the header doc, stats depends on these. `invoicing` supplies every money figure. Each module is consumed through its own barrel and answers already grouped. This file does not import them. The dependency is documented here and implemented elsewhere in the module.
- **`shop`**: owns the `NODE_SHOP_TIMEZONE` config that determines how days are bucketed. Stats has no config of its own.
- **`src/modules/stats/openapi.yaml`**: not referenced in this file's code.

## Notes
- The module owns no collection and no cache, so there is nothing to migrate or invalidate.
- Because `personalData` is empty, the module is expected to expose only aggregates. Adding per-person data would require updating this declaration.
