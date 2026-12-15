---
source: knip.config.ts
source_sha256: 46fccbd1879a175490b831dcccb3b575648dba7b80d094becfcbb9250b03c250
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T10:01:49.348191+00:00
model: claude-code:claude-sonnet-5-5
---

# knip.config.ts

## Purpose
Configuration for [knip](https://knip.dev), the tool that lists unused files, exports and dependencies by walking imports from entry points. It is read by the `code-shape` audit (`scripts/audit/code-shape/SKILL.md`), never by a gate. It only declares what knip cannot discover on its own, and everything knip reports is a candidate for the audit to judge, not a verdict.

## Key elements
- **Default export `config` (`KnipConfig`)**: the single export, with these settings:
  - **`entry`**: extra entry points on top of those knip's plugins derive from package.json, jest and eslint:
    - Module barrels `src/modules/*/index.ts`, public surface that is unused on purpose.
    - `src/modules/*/probes.ts` and `scenarios/values/*.ts`, loaded by directory scan in `scripts/contracts/client-collections-bundle.ts`.
    - `src/modules/*/rules.schema.ts`, loaded by dynamic import in `scripts/contracts/generate-shared-rule-schemas.ts`.
    - `scripts/docs/generate-*.ts`, spawned by `scripts/regenerate-artifacts.ts`.
    - Gitignored `scenarios/**/*.generated.ts`.
    - Container scripts `docker/*.{js,mjs}` and load-test scripts `tests/load/*.js`.
    - `jest.config.mutation.js` (named by `stryker.json`), `jest.config.replicas.js` and `jest.config.zammad.js` (named by `--config` flags of `npm run test:replicas` and `npm run test:zammad`).
    - `tests/replicas/support/write-notification.ts`, spawned by path from `tests/replicas/notification-fanout.test.ts`.
    - VitePress files: `docs/.vitepress/config.mts`, `docs/.vitepress/theme/index.ts`, `docs/.vitepress/theme/mermaid-options.ts`.
  - **`ignoreExportsUsedInFile`**: `{ interface: true, type: true }`, so a type used only within its own file's exported shape is not reported.
  - **`ignoreDependencies`**: `mermaid`, `@redocly/cli`, `k6`, `@swc/jest`, `@swc/core`, `@stryker-mutator/jest-runner`, `@stoplight/spectral-rulesets`. Each is used in a way an import walk cannot see (spawned, built into a runtime, or named in a config knip does not read).
  - **`ignoreBinaries`**: `openssl`, shelled out to by `scenarios/tools/generate-webhook-sink-tls.ts`.

## Relationships
No graph neighbors. The file only imports the `KnipConfig` type from `knip`, and refers to other files by path or glob in comments and patterns (the scripts, jest configs and VitePress files named above). Nothing imports it; knip reads it by convention.

## Notes
- Every `entry` glob is anchored to a repo folder. A leading `**/` would match the worktrees and the stryker sandboxes.
- knip globs `entry` patterns without applying `.gitignore`, which is why the gitignored `*.generated.ts` files can be entries and their imports get read.
- `@swc/core` is listed because it is the peer of `@swc/jest`.
- Each entry carries a comment saying why knip cannot see it. When adding one, keep that convention.
