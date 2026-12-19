---
source: eslint.config.ts
source_sha256: 79768bc4d0c1964770c413e98466d090bba1887900b1319921b70c744cced275
context_sha256: baf65e8ef624d919a5c5011280aad1d0465d89eaa8f78e9f871f86855c29c327
generated_at: 2026-12-19T10:30:27.959946+00:00
model: claude-code:claude-sonnet-5-5
---

# eslint.config.ts

## Purpose
The repository's ESLint flat-config entry point. It builds one config array with `defineConfig`. The array holds global ignores, the shared typescript-eslint type-checked rule set, and scoped blocks that adjust it. Prettier's off-switch comes last. It also defines shared selector and message constants for project-specific bans. This page covers only the first part of the file. The rest is not shown.

## Key elements
- **Default export (`defineConfig(...)`)**: the full flat config. Its documented order is ignores, shared rules, scoped blocks, then Prettier's off-switch.
- **`globalIgnores([...])`**: excludes generated or foreign files only. The list covers:
  - `tests/load/**` (k6 scripts) and `docker/mongo-init.js`;
  - `node_modules` and `dist`;
  - the docs build output and cache;
  - `tmp/**`, which holds coverage, Stryker sandboxes and in-memory Mongo data;
  - `api.generated/**` and the generated AsyncAPI types file under `src/types/`;
  - `.prism`, `.dev`, `.claude/**` (git worktrees), `.2brain/**` and `.work/**`.
- **Base presets**: `js.configs.recommended`, `tseslint.configs.strictTypeChecked` and `tseslint.configs.stylisticTypeChecked`. The type-checked tiers are used because `parserOptions.project` is already set for the parser.
- **First override block**: turns off `@typescript-eslint/no-unsafe-class-instance-assignment`. The comment says it flags Mongoose schema-option literals and structural stand-ins such as `Logger` and `ServerResponse`.
- **`TOP_LEVEL_DECLARATION`, `TOP_LEVEL_STATEMENT`, `TOP_LEVEL_OVERLOAD`**: AST selector strings for the blank-line rule (`padding-line-between-statements`). They scope the rule to the file's own top-level declarations. Imports, bare re-exports and function overload signatures are excluded.
- **`bannedDoubleCasts`**: `no-restricted-syntax` entries banning `as unknown as T` and `as any as T`. The message points to `asStub<T>()` from `tests/support/stub.ts` for test stubs.
- **`bannedEnvironmentWrites`**: `no-restricted-syntax` entries banning writes to `process.env` in tests. The banned forms are assignment, replacing it, `delete`, and `Object.assign`. The message points to `setEnvironment` and `withEnvironment` from `@tests/environment`.
- **`bannedTryCatch`**: a `TryStatement` ban for production code. A disable comment with a description is the stated escape hatch.
- **`factoriesImportPattern`**: a `no-restricted-imports` regex, `(^|/)factories$`. It blocks production imports of `factories.ts` builders, because the production image deletes `src/**/factories.ts`.
- **`sideEffectMessage(what)`**: builds the lint message for side-effect imports banned outside the service layer. It refers to `docs/understand/layers.md`.
- **Imported plugins**: `@eslint/js`, typescript-eslint, `globals`, `eslint-config-prettier`, and the unicorn, boundaries, jsdoc, regexp and jest plugins. Also `@stylistic/eslint-plugin` and the eslint-comments configs, plus `node:path`.

## Relationships
- `scripts/eslint/index.ts`: imported as `localRules` (`import localRules from './scripts/eslint'`). It supplies the project's local ESLint rules. The visible part of the file does not show how they are registered.

## Notes
- `no-restricted-syntax` and `no-restricted-imports` do not merge across config blocks. The nearest matching block replaces the list. Every block that configures these rules must spread in `bannedDoubleCasts`, `bannedEnvironmentWrites`, `bannedTryCatch` and `factoriesImportPattern`. Otherwise the ban silently lifts for those files.
- Tool configs and CLI scripts sit outside the `tsconfig` project. They are linted through scoped blocks near the bottom that switch off the type-aware program. They are not added to the ignore list.
- `tmp/**`, `.claude/**` and the other tooling directories are ignored because their copies of the project sit outside `parserOptions.project`. Typed rules would otherwise throw on them.
- The comments chose an explicit ignore list over `includeIgnoreFile`. That function would also stop linting the gitignored `*.generated.ts` files under `src/` and `scenarios/`.
- `defineConfig` from `eslint/config` replaces the deprecated `tseslint.config`.
