---
source: eslint.config.ts
source_sha256: 996a5ee146227705d6b4124116bcc6c79ef7b2d9c2dc5d633038f8011394a5a4
context_sha256: baf65e8ef624d919a5c5011280aad1d0465d89eaa8f78e9f871f86855c29c327
generated_at: 2026-12-15T05:52:25.686429+00:00
model: claude-code:claude-sonnet-5-5
---

# eslint.config.ts

## Purpose
The project's ESLint flat configuration. It builds one `defineConfig(...)` array that ignores generated or foreign files, applies the ESLint and typescript-eslint type-checked presets, adds project-specific rules, and finishes with Prettier's off-switch. The visible part of the file defines the shared constants for the restricted-syntax and restricted-import rules, and the start of the config array.

## Key elements
- **Default export** – the `defineConfig(...)` flat-config array. By the file's own comments, the order is ignores, then the shared rule set, then scoped blocks that adjust it, then Prettier last.
- **`globalIgnores([...])`** – excludes generated or foreign files only:
  - `tests/load/**` (k6 scripts)
  - `docker/mongo-init.js`
  - `node_modules` and `dist`
  - the built docs site and its cache
  - `tmp/**`
  - `api.generated/**` and a generated AsyncAPI types file under `src/types/` (produced by `npm run gen:asyncapi`)
  - `.prism`, `.dev`, `.claude`, `.2brain` and `.work`
- **Base presets** – `js.configs.recommended`, `tseslint.configs.strictTypeChecked` and `tseslint.configs.stylisticTypeChecked`.
- **Override block** – turns off `@typescript-eslint/no-unsafe-class-instance-assignment`. It flags Mongoose schema-options literals and structural stand-ins for classes.
- **Selector constants** – `TOP_LEVEL_DECLARATION`, `TOP_LEVEL_STATEMENT` and `TOP_LEVEL_OVERLOAD`. They scope the blank-line rule (`padding-line-between-statements`) to top-level declarations only. Overload signatures are exempt.
- **`bannedDoubleCasts`** – bans `as unknown as T` and `as any as T`. The message points to `asStub<T>()` from `tests/support/stub.ts` for test stubs.
- **`bannedEnvironmentWrites`** – bans assigning to, replacing, deleting from, or using `Object.assign` on `process.env` in tests. The message points to `setEnvironment` and `withEnvironment` from `@tests/environment`.
- **`bannedTryCatch`** – bans `TryStatement` in production code. A line-level disable with a description is the escape hatch.
- **`factoriesImportPattern`** – a `no-restricted-imports` regex, `(^|/)factories$`. The production image deletes `src/**/factories.ts`.
- **`sideEffectMessage(what)`** – builds the lint message for side-effect imports banned outside the service layer. It refers to `docs/understand/layers.md`.

## Relationships
- Imports `localRules` from `./scripts/eslint` (`scripts/eslint/index.ts`), the project's own ESLint rules or plugin. In the visible portion it is imported but not yet used.
- Imports these plugins and configs: `@eslint/js`, `typescript-eslint`, `globals`, `eslint-config-prettier`, `eslint-plugin-unicorn`, `eslint-plugin-boundaries`, `eslint-plugin-jsdoc`, `eslint-plugin-regexp`, `eslint-plugin-jest`, `@stylistic/eslint-plugin` and the eslint-comments configs. `path` and `defineConfig`/`globalIgnores` from `eslint/config` are also imported.

## Notes
- `no-restricted-syntax` and `no-restricted-imports` do not merge across config blocks. The nearest matching block replaces the list. Every block that configures either rule must spread in `bannedDoubleCasts`, `bannedEnvironmentWrites`, `bannedTryCatch` or `factoriesImportPattern`. Otherwise the ban is silently lifted for those files.
- The `globalIgnores` list is deliberately limited to generated or foreign files. Tool configs and CLI scripts sit outside the `tsconfig` project but are still linted. Scoped blocks near the bottom turn off the type-aware program for them.
- `tmp/**` and `.claude/**` (git worktrees) are ignored because they sit outside the `tsconfig` project. Typed rules would otherwise throw. `.prettierignore` carries a matching list.
- The ignore list is used instead of `includeIgnoreFile`, which would also stop linting gitignored `*.generated.ts` files under `src/` and `scenarios/`.
- A comment on the blank-line selectors points to a code-layout section in the project's code-comments docs, and `sideEffectMessage` points to `docs/understand/layers.md`.
