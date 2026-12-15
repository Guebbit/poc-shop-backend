---
source: tests/unit/scripts/docs/module-registry.test.ts
source_sha256: 6d3df2915eec11109e917ba845d2934aafb56093915bc9e7c33bd8ddd49da394
context_sha256: 375d579de502ebcc0e26e85ccea44a9c76eaef79b15f808e245e77402144eb29
generated_at: 2026-12-14T16:43:37.094550+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/docs/module-registry.test.ts

## Purpose
Unit tests for the generated module registry: which module folders it lists and in what order. The tests run against a scratch `src/modules` directory built in the OS temp dir. Whether the checked-in registry file is up to date is not tested here. The file's header says that is covered by `regenerate --check`.

## Key elements
- `root` – path of a throwaway temp directory, created in `beforeEach` with `mkdtempSync` and removed in `afterEach`.
- `writeModule(name, withModuleTs = true)` – helper that creates a module folder under `root`. It writes a stub `module.ts` (`export {};`) unless `withModuleTs` is false.
- `describe('renderModuleRegistry')` – tests the pure rendering from a list of names:
  - Each module gets an import such as `import adminKey from './modules/admin-key/module';`. Kebab-case names become camelCase identifiers.
  - The modules appear in the given order in the `enabledModules` array.
  - The modules appear as a string-literal union in `ModuleName`, for example `| 'admin-key'\n    | 'notes';`.
  - An empty input renders `enabledModules: AppModule[] = [];` and `ModuleName = never;`.
- `describe('moduleRegistryFor')` – tests discovery from a directory on disk:
  - A folder containing `module.ts` is listed.
  - A folder without `module.ts` is left out.
  - Modules are listed alphabetically, "whatever their dependsOn say".

## Relationships
Imports `moduleRegistryFor` and `renderModuleRegistry` from `scripts/docs/module-registry.ts`. That file is the only unit under test. The tests assert on substrings of the text those functions return.

## Notes
- Assertions use `toContain` on exact formatting, including 4-space indentation and newlines. Any change to the generator's output layout will break these tests.
- `moduleRegistryFor` takes the modules root directory as an argument, so the tests never touch the real `src/modules`.
