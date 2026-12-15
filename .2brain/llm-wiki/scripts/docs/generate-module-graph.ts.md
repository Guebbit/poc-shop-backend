---
source: scripts/docs/generate-module-graph.ts
source_sha256: 51cac54e8aec73e9523615c7d99ef36212e318f7ce941fe0074a3e4c24e1c49e
context_sha256: b639627277c9b132d94d33be0fcd78610175634797a7d841a8702c22513b5c64
generated_at: 2026-12-14T10:22:55.523778+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/generate-module-graph.ts

## Purpose

A `tsx` script that generates the module dependency graph and grouped module list in `docs/modules/start.md`, plus a per-module "neighbourhood" diagram on each module page. It reads the real import graph from `dependency-cruiser` and event subscriptions from source, so the diagrams can't silently drift from the code. With `--check` it only verifies that the generated blocks are current, and fails if they diverge. The header says this check runs in `complete`.

## Key elements

- `checkOnly` – `hasFlag('check')`; verify instead of rewrite.
- `PAGE`, `START`/`END`, `LIST_START`/`LIST_END` – the index page path (`docs/modules/start.md`) and the HTML-comment markers bounding the graph block and the module-list block. Only content between markers is replaced.
- `EventEdge` – `{ owner, subscriber, event }`: one module announcing a domain event that another subscribes to.
- `Target` – a generated block plus its page, markers and body, resolved before anything is written.
- `DESCRIPTORS` / `SUBDOMAIN` – module descriptors read via `readAllModuleDescriptors(MODULES_ROOT)`. `SUBDOMAIN` maps each module to its `module.yaml#subdomain`, used for node colouring. A module folder with no descriptor is omitted rather than guessed.
- `readEdges()` – runs `npx depcruise src/modules` with `--include-only ^src/modules/`, `--exclude /tests/`, `--collapse ^src/modules/[^/]+` and mermaid output. It parses the output into sorted module→module edges and drops `modules.ts`, the registry.
- `nodeId()` – converts a name to a valid Mermaid identifier (`-` becomes `_`).
- `eventName()` – resolves an event constant to its wire name from the owning module's `events.ts`. It falls back to the constant name.
- `moduleSourceFiles()` – lists a module's tracked non-test `.ts` files via `git ls-files`, with `module.ts` first.
- `readEventEdgesInFile()` – regex-extracts `onDomainEvent(CONST…)` calls and maps `CONST` to the sibling module it was imported from (`@modules/<owner>`). Self-subscriptions are skipped.
- `readEventEdges()` – gathers event edges across all modules in `SUBDOMAIN`, sorted.
- `renderNeighbourhood()` – draws one module among its neighbours as a Mermaid `flowchart LR`: solid arrows for imports, dotted labelled arrows for events, nodes coloured by subdomain, and the module itself highlighted as `centre`. A module with no neighbours gets a sentence instead of a diagram.
- `render()` – draws the whole-repo `flowchart TD` from the import edges only, grouping nodes by subdomain with isolated modules listed separately. It is cut off in the provided source.

## Relationships

- `scripts/cli.ts` – supplies `hasFlag` for the `--check` flag.
- `scripts/fail-script.ts` – supplies `failScript`, imported for failure reporting. Its call sites are not in the visible portion.
- `scripts/modules-on-disk.ts` – supplies `MODULES_ROOT` and `REPO_ROOT` (aliased `ROOT`) for locating modules, docs and the cruiser working directory.
- `scripts/docs/module-descriptor.ts` – supplies `readAllModuleDescriptors` and the `ModuleDescriptor` type, the source of subdomain labels.
- `scripts/docs/marker-block.ts` – supplies `applyMarkerBlocks`, the in-place rewrite of marker-bounded blocks.
- `scripts/docs/module-catalog.ts` – supplies `readCatalog` and `renderModuleList`, used for the grouped module list block.
- `src/modules/observability/services/stream.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts` – related through the dependency graph. The visible code shows no direct interaction.

## Notes

- The index graph is imports-only on purpose, because the surrounding prose argues exactly that. Event edges appear only in the per-module neighbourhoods.
- Event edges point opposite to the import: a subscriber imports the owner's constant, so the import points at the owner while the event travels to the subscriber.
- Event detection is regex-based and relies on a fixed shape: `onDomainEvent(CONST, …)` with `CONST` imported by name from `@modules/<owner>`. Other forms aren't detected. Subscriptions may live in any of a module's own files, not just `module.ts`.
- Tests are excluded from both the import sweep and the event scan. Specs reach sibling barrels and would roughly double the reported edges.
- `readEdges` shells out to `npx depcruise` with `.dependency-cruiser.cjs`. `moduleSourceFiles` shells out to `git ls-files`, so untracked files are not scanned.
- A stray `/** Every module folder under src/modules. */` doc comment sits directly above the `PAGE` doc comment with no declaration of its own.
