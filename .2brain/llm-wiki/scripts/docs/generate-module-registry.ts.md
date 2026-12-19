---
source: scripts/docs/generate-module-registry.ts
<<<<<<< HEAD
source_sha256: a7c25b26090c4e041eb74add187ab654d44edf123edc1d646d4925c2ead9a455
context_sha256: 874fd645cb897f1bf849b05ec37d4426515be94b7779190d600628e076e70594
generated_at: 2026-12-14T10:23:03.980802+00:00
=======
generated_at: 2026-12-19T06:04:57.653651+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/generate-module-registry.ts

## Purpose
<<<<<<< HEAD
A small executable script (`#!/usr/bin/env tsx`, run via `npm run regenerate`) that writes `src/modules.ts` from the module folders on disk. With `--check`, it reports drift instead of writing.

## Key elements
- **Top-level `writeOrCheck(...)` call** – the script's only action. It has no exported functions or classes.
  - Target path: `<MODULES_ROOT>/../modules.ts`.
=======
A small CLI entry script (run with `tsx`, invoked via `npm run regenerate`) that writes a generated module registry file, `modules.generated.ts`, built from the module folders. With `--check`, it reports drift instead of writing.

## Key elements
- **Top-level `writeOrCheck(...)` call**: the file's only logic. It has no exports.
  - Target path: `path.join(MODULES_ROOT, '..', 'modules.generated.ts')`, i.e. a `modules.generated.ts` file in the parent directory of `MODULES_ROOT`.
>>>>>>> core
  - Content: `moduleRegistryFor(MODULES_ROOT)`.
  - Description label: `'the module folders'`.
  - Regenerate command: `'npm run regenerate'`.

## Relationships
<<<<<<< HEAD
- `scripts/contracts/generated-file.ts` – provides `writeOrCheck`, which writes the generated file or checks it for drift. Presumably the `--check` handling lives there, since this file doesn't parse flags itself.
- `scripts/docs/module-registry.ts` – provides `moduleRegistryFor`, which produces the generated file's contents from the modules root.
- `scripts/modules-on-disk.ts` – provides `MODULES_ROOT`, the modules directory. It is used both as the input to `moduleRegistryFor` and to locate the output file.

## Notes
- The output file sits one directory above `MODULES_ROOT`, as a sibling of the modules directory. Its path is inferred from `MODULES_ROOT/..`, so the exact location depends on that constant's value.
- The last two arguments to `writeOrCheck` appear to be a source description and the command to rerun. They are most likely used in drift or failure messages, but that behavior is defined in `generated-file.ts`, not here.
=======
- **`scripts/docs/module-registry.ts`**: supplies `moduleRegistryFor`, which produces the generated file's contents from the module root.
- **`scripts/modules-on-disk.ts`**: supplies `MODULES_ROOT`. This is both the scan root and the anchor for the output path.
- **`scripts/contracts/generated-file.ts`**: supplies `writeOrCheck`. It does the writing, or the drift check when `--check` is passed.

## Notes
- The script only wires the pieces together. Generation logic lives in `module-registry.ts`, and write/check behavior lives in `generated-file.ts`.
- The file's code doesn't parse `--check`. The header comment says `--check` is supported, so presumably `writeOrCheck` handles it.
- The output file is generated, so it shouldn't be edited by hand.
>>>>>>> core
