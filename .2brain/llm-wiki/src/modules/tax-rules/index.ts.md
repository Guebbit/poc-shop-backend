---
source: src/modules/tax-rules/index.ts
source_sha256: 0ab9958be77b8b14878038a5cb0a3c2dc00fe7a70cb4f91db06f0a52cd85d27e
context_sha256: d02953942dcb9074ca9e7f6bf532bf80c7ae03dd3ac38283f952c57c8020f50b
generated_at: 2026-12-19T12:18:29.569870+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/index.ts

## Purpose
Public barrel of the `tax-rules` module. It is the only surface sibling modules may import from. It re-exports the module's service, events and model types, and nothing else. Its doc comment says the service answers two reads: `rateFor` and `countryRulesAt`.

## Key elements
- `export * from './events'`: the module's event name(s).
- `export * from './services'`: the tax-rules service, with the two reads `rateFor` and `countryRulesAt`.
- `export type * from './model'`: the row types only. The model's runtime value is not exported.

## Relationships
- `src/modules/tax-rules/events.ts`, `src/modules/tax-rules/services/index.ts` and `src/modules/tax-rules/model.ts` are re-exported from here.
- Consumers elsewhere in the codebase include `src/modules/orders/services/place.ts`, `src/modules/products/tax.ts` and `src/modules/shop-tasks/module.ts`. These files are listed as graph neighbours of the barrel. The file content doesn't show what each one imports.
- `scenarios/tax-rules.ts` and `src/modules/cart/tests/integration/checkout-tax-rate-missing.test.ts` are also neighbours. The content doesn't show how they use the barrel.

## Notes
- Per the file's doc comment, a module barrel may export services, domain rules, events, emails and the model's types. It must never export a repository, the model's runtime value, a wiring file or `factories.ts`.
- Keeping `model` to `export type *` stops siblings from reaching the runtime model.
- The doc comment points to `docs/understand/strategic-ddd.md` and `docs/modules/tax-rules.md` for the reasoning behind the barrel convention.
