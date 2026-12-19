---
source: src/modules.ts
source_sha256: c2ac95695b0e4429e96a3329a87e85e8c5e4749026e480f18192930734e2ae54
context_sha256: 1cd6580cbd3b829614a450b051f017f4526c9ca429bd4fd062e1662807411b81
generated_at: 2026-12-19T11:09:33.503088+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules.ts

## Purpose
The single registry of which domain modules this build serves. It re-exports the generated module list and derives two helpers from it. Nothing in the file names a specific module. Adding or removing a module means adding or deleting a folder under `src/modules/` and running `npm run regenerate`.

## Key elements
- `enabledModules`, `ModuleName`: re-exported from the generated module list. `enabledModules` is the list of module manifests. `ModuleName` is the type of their names.
- `servedModuleNames`: a `ReadonlySet<string>` of every enabled module's `name`, built once. It decides whether a contract path is one this server can answer (the 405 guard and the `OPTIONS` answer).
- `enabledModuleDirectories(kind)`: takes `'locales'` or `'templates'`. It returns the directories from each enabled module's manifest field of that kind, in registry order, skipping modules that don't ship one. The doc comment names two consumers: `bootI18n` (for `locales`) and `registerTemplateDirectories` (for `templates`).

## Relationships
- The neighbors listed (`src/app.ts`, `src/app/boot-rendering.ts`, `src/app/config.ts`, `src/app/config-routes.ts`, `src/app/jobs.ts`, the `scripts/ops/*` and `scripts/docs/*` scripts, `scripts/db/index-sync.ts`, `scripts/setup/required-keys.ts` and `scenarios/check.ts`) are related to it in the dependency graph. The file's own content doesn't show how each one uses it.
- `docs/understand/layers-quick-map.md` is also a neighbor.
- Contract bundlers and the registry generator don't read this list. They discover modules from disk instead, because the bundlers run before `enabledModules` can be imported.

## Notes
- `enabledModules` can't be imported until the generated `@api/` client exists, because the modules import it. That is why the bundlers use disk discovery.
- Any break that appears after adding or removing a module is described in the header as real coupling worth seeing.
- The module list is generated, so regenerate it rather than editing it by hand.
