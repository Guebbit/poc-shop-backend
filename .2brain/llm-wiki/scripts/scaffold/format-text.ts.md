---
source: scripts/scaffold/format-text.ts
source_sha256: bb373360ebb6fab8a32c93ecaa898ec63d23525020bda4b879a370da3a3bf539
context_sha256: 706ff93b8ca36e08dc04caf0efaae000bc19b0006eb312e369f20e9883940aae
generated_at: 2026-12-14T10:29:57.231631+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/format-text.ts

## Purpose
Provides the text-formatting step for scaffolding scripts, placed behind a small seam. The real implementation uses Prettier with the repo's configuration. A unit test can pass an identity formatter instead, because Prettier's dynamic imports need a Node flag that Jest does not set, so Prettier cannot load there.

## Key elements
- `FormatText` (type): `(root, file, content) => Promise<string>`. It turns raw text into what `prettier:check` accepts for `file`.
- `formatWithRepoConfig` (const): the real `FormatText` implementation.
  - It calls Prettier's `getFileInfo` with `ignorePath` set to `<root>/.prettierignore`. If the file is ignored, it returns the content unchanged.
  - Otherwise it calls `format` with the options from `resolveConfig(file, { editorconfig: true })` plus `filepath: file`. `filepath` selects the parser (ts, yaml, md) and the config.

## Relationships
The neighbor scripts are `scripts/scaffold/apply.ts`, `scripts/scaffold/scaffold-module.ts`, `scripts/scaffold/scenario-registry.ts`, `scripts/contracts/generate-shared-rule-schemas.ts` and `scripts/docs/generate-scenario-registries.ts`. They are linked to this file in the dependency graph, and this file does not import any of them. Presumably they are consumers that format generated or edited text through `FormatText`; the file itself does not show how each one uses it.

`tests/unit/scripts/scaffold/apply.test.ts` is related as the unit-test case described in the module doc: it supplies an identity formatter in place of `formatWithRepoConfig`.

## Notes
- `editorconfig: true` is set explicitly because the Prettier API, unlike the CLI, does not read `.editorconfig` by default.
- Honoring `.prettierignore` stops a hand-formatted shared file that the repo excludes from being reflowed wholesale around a one-line edit.
- `file` must be an absolute path. `root` is the repo root, where `.prettierignore` sits.
