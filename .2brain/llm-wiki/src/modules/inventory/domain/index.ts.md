---
source: src/modules/inventory/domain/index.ts
source_sha256: 7502b56979a5c5de035254a1c5c895939cda00510a35dac20792df404776f8b4
context_sha256: cb6433f6f5308b871a6baef3eef145ceebb911756536336288913a87c2ba2ee9
generated_at: 2026-12-14T12:38:20.376714+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/domain/index.ts

## Purpose
Barrel file for the inventory module's domain layer. It re-exports the layer's pure rules, which are free of Express, Mongoose and every tier, so the rest of the module can import them from one place. The doc comment says the domain layer holds rules testable without a database, above all the reason→delta table. It says the conditional writes that enforce those rules, the ledger row and the HTTP envelopes belong elsewhere.

## Key elements
- `counterDeltaFor`, `roomOn` — re-exported from `./transitions`.
- `CounterDelta`, `HoldKind` — types re-exported from `./transitions`.
- `takeFromHold`, `withAdded` — re-exported from `./hold-lines`.
- `HoldLine`, `HoldTake` — types re-exported from `./hold-lines`.

The file contains no logic of its own.

## Relationships
- Re-exports from `src/modules/inventory/domain/transitions.ts` and `src/modules/inventory/domain/hold-lines.ts`. These are the only two implementation files it exposes.
- `src/modules/inventory/tests/unit/transitions.test.ts` and `src/modules/inventory/tests/unit/hold-lines.test.ts` cover those two underlying files.
- The graph links this file to the module's `src/modules/inventory/index.ts`, `src/modules/inventory/model.ts`, `src/modules/inventory/repository.ts` and the service files (`src/modules/inventory/services/holds.ts`, `levels.ts`, `reserve.ts`, `top-up.ts`, `transition.ts`, `types.ts`). The file itself shows only the re-exports, so it doesn't show how each of these uses it.

## Notes
- The doc comment says the layer is lint-guaranteed to stay free of Express, Mongoose and tier imports. New exports added here should keep to that.
- The module doc points to `docs/understand/domain-layer.md#_1-the-folder` for the layer's conventions.
