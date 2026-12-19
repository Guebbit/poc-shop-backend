---
source: src/modules/stats/module.ts
source_sha256: c6fd909a4d80514ee8069adc0226ff08441132d8eec9de33795c98d691fae651
context_sha256: b68163a8c78e3066c82b014601742c247f25dee3050c083a912cc1522527f2f1
generated_at: 2026-12-19T12:12:57.638686+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stats/module.ts

## Purpose
Manifest entry for the `stats` module, which provides the sales numbers behind the staff dashboard. It stores nothing and precomputes nothing. Figures are composed on read from other modules (`invoicing`, `orders`, `payments`, `returns`), and each of those answers already grouped.

## Key elements
- **Default export**: an object that `satisfies AppModule` (type imported from `@kernel/registry`), with these fields:
  - `name: 'stats'`
  - `mounts`: one entry, `basePath: '/stats'`, serving the `router` from `./routes`
  - `personalData: []`: declares no personal data, because every figure is an aggregate and customers are counted by id
  - `locales`: the `locales` directory next to this file (`path.join(__dirname, 'locales')`)

## Relationships
- **`src/kernel/registry.ts`**: supplies the `AppModule` type that constrains the manifest shape. The import is type-only.
- **`src/modules/stats/routes.ts`**: supplies `router`, which is mounted at `/stats`.
- **`src/modules/tax-rules/module.ts`**: the file shows no direct interaction with it. It is a neighboring module manifest.
- The header comment says the module depends on `invoicing` (every money figure), `orders`, `payments` and `returns`, each through its own barrel. This file does not import them. Any such access happens elsewhere.

## Notes
- Per the header comment, the module has no collection, no cache and no config of its own.
- Its notion of "days" follows `NODE_SHOP_TIMEZONE`, which the `shop` module owns.
- The empty `personalData` array is deliberate. If a figure ever stopped being an aggregate, this declaration would need to change.
