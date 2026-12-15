---
source: src/modules/addresses/index.ts
source_sha256: 8612148c1fcb2eb19b43cea9481c9fb67ab7e98db06f1d70e6124227ecf7ef95
context_sha256: 25611a22423236167d3c5dbef302fbfbbf19c06b4a90030e98221980027013d6
generated_at: 2026-12-14T12:02:47.745126+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/index.ts

## Purpose
Public barrel for the `addresses` module. Its header comment says it is the only surface a sibling module may import. It re-exports the module's service API and its types, so other modules never reach into internal files.

## Key elements
- `export * from './service'` re-exports all runtime exports from the service file.
- `export type * from './model'` re-exports only the types from the model file.
- `export type * from './presenter'` re-exports only the types from the presenter file.

The file defines no logic of its own.

## Relationships
- `./service` (`src/modules/addresses/service.ts`): the only source of runtime values exposed through the barrel.
- `./model` and `./presenter` (`src/modules/addresses/model.ts`, `src/modules/addresses/presenter.ts`): exposed as types only, so consumers can't import runtime values from them through this file.
- `src/modules/cart/services/checkout.ts`, `src/modules/cart/tests/integration/service.test.ts` and `src/modules/users/tests/integration/minimise-addresses.test.ts`: files outside the addresses module that sit alongside it in the dependency graph. They are the kind of sibling-module consumers this barrel exists for.

## Notes
- The runtime/type split is deliberate. `export type *` keeps model and presenter internals out of the runtime surface.
- The header comment points to `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` and `docs/modules/addresses.md#its-neighbourhood` for the rule and the module's neighbourhood.
- Anything that should be reachable from other modules has to be exported through this file.
