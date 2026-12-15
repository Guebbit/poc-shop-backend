---
source: tests/unit/scripts/eslint/barrel-allowed-sources.test.ts
source_sha256: 6493baca97f6d27966f5d44684e7156384479d3abe8fb76299249d41da4e2c53
context_sha256: 18292c15d49e8c2ac215e133e7a54fa8e10004a51ef82f92fb075e84125dbbed
generated_at: 2026-12-14T16:44:11.691025+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/eslint/barrel-allowed-sources.test.ts

## Purpose
Unit tests for the `barrelAllowedSources` ESLint rule, which controls what a module's barrel (`index.ts`) may re-export. It uses ESLint's `RuleTester` with one known-bad input per check, rather than a case table. The star, named and model-name-heuristic paths each independently guard against a repository or wiring file leaving the barrel.

## Key elements
- `tester`: a `RuleTester` configured with the `@typescript-eslint/parser`, `ecmaVersion: 'latest'` and `sourceType: 'module'`. The TS parser is required because `export type *` is TypeScript-only syntax.
- `tester.run('barrel-allowed-sources', barrelAllowedSources as never, {...})`: runs the valid and invalid snippets.
- **Valid cases**:
  - `export type * from './model'`.
  - `export type * from './presenter'` and `'./presenters'`.
  - Named picks from `./tax` and `./config`, allowed only when the filename is `src/modules/products/index.ts`.
- **Invalid cases**, by `messageId`:
  - `modelAsValue`: `export * from './model'`.
  - `repositoryExport`: star or named export from `./repository`, including the source-less `import {…}; export {…}` form.
  - `wiringExport`: `export type * from './routes'`, since wiring is rejected even as a type-only star export.
  - `modelNamedValue`: `export { userSchema } from './model'`, checked by name rather than by source.
  - `notAllowed`: the `./tax` named export from `src/modules/delivery/index.ts`.
  - `presenterAsValue`: `export * from './presenter'`.
  - `presenterNamedValue`: named export of `presentProduct`, directly or via the source-less form.

## Relationships
- Imports `barrelAllowedSources` from `scripts/eslint/barrel-allowed-sources.ts` and tests it. It is cast `as never` to satisfy the `RuleTester` typing.

## Notes
- The `tax` and `config` allowances are scoped by the linted file's path, not just the source stem. The delivery-barrel invalid case guards this.
- The source-less re-export cases check that the rule resolves the export through its own import map, since the export statement has no `from`.
- Types-only star exports are allowed for model and presenter, but never for repository or wiring files.
- The header comment points to `comment-links.test.ts` for the reasoning behind the one-known-bad-input-per-check style.
