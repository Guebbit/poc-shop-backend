---
source: src/modules/observability/services/figures.ts
source_sha256: f1f244748aa1faca9b5df28293da3abe79bb2dfcfae3ea62a21175114238f72f
context_sha256: c08c542677de4590dca0f578dd652a43ff95481d147eb0f0e5c113934a524195
generated_at: 2026-12-14T13:14:28.098158+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/services/figures.ts

## Purpose
Holds the module-level registry of "figures". These are the totals other modules contribute to the metrics overview (`AppModule.figures`). The file stores them after registration and reads them all to answer one overview request. It names no figure itself and imports no sibling module.

## Key elements
- `figures` (private, module-level `let`): a read-only record keyed `<module>.<name>`, with each value a `() => Promise<number>` reader. It starts empty and stays empty until `onRegistered` supplies the figures.
- `setFigures(registered)`: replaces the whole registry with the given lookup. It is called once at boot, and tests call it again to install a fixture and to restore.
- `readFigures()`: runs every registered reader at once with `Promise.all`, in registration order. It returns `Promise<ObservabilityFigure[] | undefined>`.
  - It resolves `undefined` when nothing is registered, so the answer has no `figures` member.
  - A successful read gives `{ key, value }`.
  - A failed read is logged with `logger.error` (message `overview figure could not be read`, plus the figure key and the error). That figure is answered as `{ key }` with no `value`, so a client can tell it from zero.

## Relationships
- `src/modules/observability/module.ts`: its `onRegistered` calls `setFigures` with the lookup that `resolveFigures` built.
- `src/infrastructure/adapters/logger.ts`: supplies the `logger` used to report figures that fail to read.
- `src/types/index.ts`: supplies the `ObservabilityFigure` type.
- `src/modules/observability/services/index.ts`: the services barrel for this module.
- `src/modules/observability/tests/unit/figures.test.ts`: the unit tests for this file.
- `src/modules/observability/tests/contract/api.contract.test.ts`: the contract test for the API.
- `scripts/contracts/asyncapi-bundles.ts`: related through the dependency graph.

## Notes
- Each reader is wrapped in `Promise.resolve().then(read)`, so a synchronous throw is handled like a rejection.
- There is no timeout of its own. A slow query is ended by the database's `NODE_MONGO_MAX_TIME_MS`, and that failure lands in the catch branch.
- One failing figure never affects the others.
- The registry is mutable shared state. `setFigures` replaces it wholesale rather than merging.
