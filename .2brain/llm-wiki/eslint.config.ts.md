---
source: eslint.config.ts
generated_at: 2026-12-14T09:56:55.555005+00:00
model: claude-code:claude-sonnet-5-5
---

# eslint.config.ts

## Purpose
The project's ESLint flat configuration. It exports one `defineConfig(...)` array: global ignores first, then the shared rule set (ESLint recommended plus typescript-eslint strict and stylistic type-checked presets), then scoped blocks that adjust it, and Prettier's off-switch last. The type-aware presets rely on `parserOptions.project`, so rules like `no-floating-promises` and `no-misused-promises` are available.

## Key elements
- **Default export (`defineConfig(...)`)**: the whole flat-config array. `defineConfig` replaces the deprecated `tseslint.config`.
- **`globalIgnores([...])`**: excludes generated or foreign files only. The comments in the file give the reasons for each entry:
  - `tests/load/**`: k6 scripts that run in the k6 runtime.
  - `docker/mongo-init.js`: a script run by mongosh.
  - `node_modules` and `dist`.
  - The built VitePress docs output and its cache, under `docs/.vitepress/`.
  - `tmp/**`: coverage, mutation reports and Stryker sandboxes.
  - `api.generated/**` and the generated AsyncAPI types file under `src/types/`.
  - `.prism`, `.dev`, `.claude/**` (git worktrees), `.2brain/**` and `.work/**`.
- **Presets**: `js.configs.recommended`, `tseslint.configs.strictTypeChecked`, `tseslint.configs.stylisticTypeChecked`. The first block after them turns off `@typescript-eslint/no-unsafe-class-instance-assignment`, because it flags Mongoose schema-option literals and structural class stand-ins.
- **Imported plugins**: `globals`, `eslint-config-prettier`, unicorn, boundaries, jsdoc, regexp, jest, `@stylistic`, and the eslint-comments configs. `path` is also imported. The visible part of the file does not show how these are wired in.
- **Shared selector and message constants** (reused in the rule blocks):
  - `TOP_LEVEL_DECLARATION`, `TOP_LEVEL_STATEMENT` and `TOP_LEVEL_OVERLOAD`: AST selectors for the blank-line rule (`padding-line-between-statements`). They are scoped to `Program > …` so that it applies only to top-level declarations and not inside function bodies. Overload signatures are exempt.
  - `bannedDoubleCasts`: bans `as unknown as T` and `as any as T`. The message points to `asStub<T>()` in `tests/support/stub.ts` for test stubs.
  - `bannedEnvironmentWrites`: bans assigning, replacing or deleting `process.env`, or using `Object.assign` on it, in tests. The message points to `setEnvironment` / `withEnvironment` from `@tests/environment`.
  - `bannedTryCatch`: bans `TryStatement` in production code, with an escape hatch of a line-level disable that includes a description.
  - `factoriesImportPattern`: a `no-restricted-imports` regex, `(^|/)factories$`. The production image deletes `src/**/factories.ts`.
  - `sideEffectMessage(what)`: builds the lint message for side-effect imports banned outside the service layer. It points to `docs/understand/layers.md`.
- **Local rules**: `localRules` is imported from `./scripts/eslint`. The visible part does not show where it is registered.

## Relationships
- `scripts/eslint/index.ts`: imported as `localRules` (`import localRules from './scripts/eslint'`). It supplies the project's own custom ESLint rules or plugin to this config.

## Notes
- `no-restricted-syntax` and `no-restricted-imports` do not merge across config blocks. The nearest matching block replaces the list. Every block that configures either rule must therefore spread in `bannedDoubleCasts`, `bannedEnvironmentWrites`, `bannedTryCatch` and `factoriesImportPattern` as relevant. Otherwise the ban silently lifts for those files.
- Tool configs and CLI scripts sit outside the `tsconfig` project. The comments say they are linted through scoped blocks near the bottom of the file, which switch off the type-aware program rather than the whole linter.
- The ignore list is used instead of `includeIgnoreFile`, so gitignored `*.generated.ts` files under `src/` and `scenarios/` remain linted. The exceptions are the explicit ignores, such as the generated AsyncAPI types file.
- `.prettierignore` is said to carry a list matching the `.claude/**` ignore.
- The file is large, and only its first part was available for this page. The scoped blocks beyond it are not described here.
