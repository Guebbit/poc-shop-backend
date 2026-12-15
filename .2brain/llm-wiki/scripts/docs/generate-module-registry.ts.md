---
source: scripts/docs/generate-module-registry.ts
source_sha256: a7c25b26090c4e041eb74add187ab654d44edf123edc1d646d4925c2ead9a455
context_sha256: 874fd645cb897f1bf849b05ec37d4426515be94b7779190d600628e076e70594
generated_at: 2026-12-14T10:23:03.980802+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/generate-module-registry.ts

## Purpose
A small executable script (`#!/usr/bin/env tsx`, run via `npm run regenerate`) that writes `src/modules.ts` from the module folders on disk. With `--check`, it reports drift instead of writing.

## Key elements
- **Top-level `writeOrCheck(...)` call** – the script's only action. It has no exported functions or classes.
  - Target path: `<MODULES_ROOT>/../modules.ts`.
  - Content: `moduleRegistryFor(MODULES_ROOT)`.
  - Description label: `'the module folders'`.
  - Regenerate command: `'npm run regenerate'`.

## Relationships
- `scripts/contracts/generated-file.ts` – provides `writeOrCheck`, which writes the generated file or checks it for drift. Presumably the `--check` handling lives there, since this file doesn't parse flags itself.
- `scripts/docs/module-registry.ts` – provides `moduleRegistryFor`, which produces the generated file's contents from the modules root.
- `scripts/modules-on-disk.ts` – provides `MODULES_ROOT`, the modules directory. It is used both as the input to `moduleRegistryFor` and to locate the output file.

## Notes
- The output file sits one directory above `MODULES_ROOT`, as a sibling of the modules directory. Its path is inferred from `MODULES_ROOT/..`, so the exact location depends on that constant's value.
- The last two arguments to `writeOrCheck` appear to be a source description and the command to rerun. They are most likely used in drift or failure messages, but that behavior is defined in `generated-file.ts`, not here.
