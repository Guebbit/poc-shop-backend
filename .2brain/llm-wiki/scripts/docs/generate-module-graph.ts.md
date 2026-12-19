---
source: scripts/docs/generate-module-graph.ts
source_sha256: ee4478a5bb6011eef26b0686af1bf299e8cdc5eb9b83cb3fb3bba5ee2bdd85b5
context_sha256: b639627277c9b132d94d33be0fcd78610175634797a7d841a8702c22513b5c64
generated_at: 2026-12-19T10:41:45.041023+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/generate-module-graph.ts

## Purpose
A `tsx` script that generates the module dependency graph and the grouped module list in `docs/modules/start.md`. It also generates one neighbourhood diagram per module page. The diagrams come from real imports (via `dependency-cruiser`) and from `onDomainEvent` subscriptions. This replaces a hand-drawn graph that would go stale after the next import. With `--check` it only verifies that the generated blocks match the files, and it fails if they differ. Per the header, that check runs in `complete`.

## Key elements
- `checkOnly`: `hasFlag('check')`. When set, the script verifies the blocks instead of rewriting them.
- `PAGE`, `START`/`END`, `LIST_START`/`LIST_END`: the index page `docs/modules/start.md` and the HTML-comment markers around the graph block and the module-list block. Only the text between markers is replaced.
- `EventEdge`: an `{ owner, subscriber, event }` record for one cross-module domain event.
- `Target`: a generated block with its page (`file`), `start`/`end` markers and `body`, resolved before anything is written.
- `DESCRIPTORS` / `SUBDOMAIN`: the descriptors read with `readAllModuleDescriptors(MODULES_ROOT)`, and a name → `subdomain` map taken from `module.yaml`. A module folder with no descriptor is left out of the map instead of being guessed at.
- `readEdges()`: runs `npx depcruise src/modules` with these options:
  - `--include-only ^src/modules/`
  - `--exclude /tests/`
  - `--collapse ^src/modules/[^/]+`
  - mermaid output, using `.dependency-cruiser.cjs`

  It parses the mermaid text into sorted module → module edges and drops `modules.ts`, the registry.
- `nodeId(name)`: replaces `-` with `_` to make a valid Mermaid identifier.
- `eventName(owner, constant)`: looks up the wire name of an event constant in `src/modules/<owner>/events.ts`. It falls back to the constant name.
- `moduleSourceFiles(moduleName)`: lists the module's git-tracked `.ts` files, excluding `/tests/`, with `module.ts` first.
- `readEventEdgesInFile(source, subscriber)`: maps symbols imported from `@modules/<x>` to their owners. It then collects `onDomainEvent(CONST …` calls, skipping self-subscriptions.
- `readEventEdges()`: gathers event edges across every module's source files and sorts them.
- `renderNeighbourhood(name, edges, events)`: builds a Mermaid `flowchart LR` for one module. Solid arrows are imports and dotted arrows are events. Nodes are coloured by subdomain (core, supporting, generic), and the centre module has its own class. A module with no neighbours gets a sentence instead of a diagram.
- `render(edges)`: builds the whole-repo `flowchart TD` from imports only. It declares every module and tracks which are connected and which are isolated. The visible part of the file ends partway through this function.

## Relationships
- `scripts/cli.ts`: supplies `hasFlag` for the `--check` flag.
- `scripts/docs/marker-block.ts`: supplies `applyMarkerBlocks`, which writes or checks the marker-delimited blocks.
- `scripts/docs/module-catalog.ts`: supplies `readCatalog` and `renderModuleList`, which produce the grouped module list.
- `scripts/docs/module-descriptor.ts`: supplies `readAllModuleDescriptors` and the `ModuleDescriptor` type, the source of each module's subdomain.
- `scripts/modules-on-disk.ts`: supplies `MODULES_ROOT` and `REPO_ROOT` (imported as `ROOT`).
- `scripts/fail-script.ts`: supplies `failScript`, which is imported for error exit. Its call sites are not in the visible part of the file.
- `src/modules/observability/services/stream.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts` are graph neighbours, but no direct interaction is visible in the shown content.

## Notes
- The index map uses imports only on purpose, because the surrounding prose argues that point. Event edges appear only in the per-module diagrams.
- `--exclude /tests/` matters: co-located specs may reach sibling barrels, which would roughly double the reported edges. `moduleSourceFiles` applies the same exclusion for event scanning.
- Event subscriptions are found by regex. They only resolve when the call has the form `onDomainEvent(CONST, …)` with `CONST` imported from `@modules/<sibling>`. The scan covers all of a module's own files, not just `module.ts`.
- `readEdges` runs `npx depcruise` and `moduleSourceFiles` runs `git ls-files`, so both need to run from a working repo checkout.
- Hand-written prose around the markers is never touched.
