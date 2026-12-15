---
source: src/modules.ts
source_sha256: c2ac95695b0e4429e96a3329a87e85e8c5e4749026e480f18192930734e2ae54
context_sha256: 619bdcfff55c1a72add6aad4315d43cca34860321b05d3e5c5a8fe69b1180b58
generated_at: 2026-12-14T11:22:16.372512+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules.ts

## Purpose
The single registry of which domain modules this build serves. The module list itself lives in a generated file, so this file names no module. Adding or removing one means adding or deleting a folder under `src/modules/` and running `npm run regenerate`. This file re-exports that list and derives two helpers from it.

## Key elements
- `enabledModules`, `ModuleName`: re-exported from the generated modules file. They are the registry list and its name type.
- `servedModuleNames`: a `ReadonlySet<string>` of the enabled modules' names, built once. It decides whether a contract path is one this server can answer (the 405 guard and the `OPTIONS` answer).
- `enabledModuleDirectories(kind)`: takes `'locales'` or `'templates'`. It returns the directories that the enabled modules declare for that kind, in registry order, skipping modules that ship none. `bootI18n` consumes the `locales` list. `registerTemplateDirectories` (in the mailer) consumes the `templates` list.

## Relationships
The listed neighbors (the app boot and config files under `src/app/`, `scenarios/check.ts`, and the `scripts/db`, `scripts/docs`, `scripts/ops` and `scripts/setup` files) are connected to this file through the dependency graph. The file's own content does not show which of them import which exports, so no per-file usage is claimed here.

Interactions that the file itself documents:
- The module list comes from a generated sibling file that this file imports and re-exports.
- `bootI18n` and the mailer's `registerTemplateDirectories` consume `enabledModuleDirectories`, as listed above.
- The generator and the contract bundlers discover modules from disk rather than reading this registry.

## Notes
- Contract bundlers cannot read this list. They run before `enabledModules` is importable, because the modules import the generated `@api/` client that the bundler produces. They therefore scan the disk instead.
- Any break caused by adding or removing a module is treated as real coupling worth seeing.
