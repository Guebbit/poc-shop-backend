---
source: scripts/modules-on-disk.ts
source_sha256: d65a2046f2869acc55c00bccd34073a88980455085b9fa84ff24953966703d09
context_sha256: 2655b778b67d24cd46d2e305081f0628abe470082303277d30058014152edd77
generated_at: 2026-12-14T10:25:36.183143+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/modules-on-disk.ts

## Purpose
Single place where build scripts ask "where is the repo, and which modules ship X?" Any step that needs each module carrying a contract fragment, probe list, or descriptor reads it here instead of walking `src/modules` its own way.

## Key elements
- `REPO_ROOT` — absolute path to the repo root (`..` from `scripts/`, resolved via `__dirname`).
- `MODULES_ROOT` — the real `src/modules` directory under `REPO_ROOT`.
- `modulesWith(modulesRoot, file)` — lists the module directories under `modulesRoot` that contain `file` (a file or folder such as `openapi.yaml` or `tests`, relative to the module folder). Returns module names sorted alphabetically.

## Relationships
The neighbor files (the `scripts/contracts/*` assembly, bundle and registry scripts, `scenarios/rate-limits.ts`, and `scripts/audit/code-shape/scripts/generate-shallow-candidates.ts`) are linked to it through the dependency graph. These are presumably the consumers that need per-module discovery. The file itself imports only `node:fs` and `node:path`, and it points callers that want a narrative order at `orderSections`, which is not defined here.

## Notes
- `modulesWith` takes the modules root as a parameter instead of using `MODULES_ROOT`, so tests can point it at a scratch tree.
- Only directories directly under the root are considered as modules, and presence is checked with `existsSync`, so files and folders both count.
- Output order is alphabetical only; any other ordering is the caller's job.
- It uses `toSorted()`, which needs Node 20 or later.
