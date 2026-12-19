---
source: scripts/docs/generate-module-registry.ts
generated_at: 2026-12-19T10:41:52.855738+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/generate-module-registry.ts

## Purpose
A small CLI entry point (run with `tsx`) behind `npm run regenerate`. It writes a generated module registry file, `modules.generated.ts`, built from the module folders on disk. With `--check`, it reports drift instead of writing.

## Key elements
- **Top-level `writeOrCheck(...)` call**: the file's only logic. It has no exported functions or classes.
  - Target path: `path.join(MODULES_ROOT, '..', 'modules.generated.ts')`, in the parent directory of the modules root.
  - Content: `moduleRegistryFor(MODULES_ROOT)`.
  - The last two arguments are the description `'the module folders'` and the regenerate command `'npm run regenerate'`.

## Relationships
- **`scripts/contracts/generated-file.ts`**: provides `writeOrCheck`, which does the file writing or the drift check.
- **`scripts/docs/module-registry.ts`**: provides `moduleRegistryFor`, which produces the generated file's contents from the modules root.
- **`scripts/modules-on-disk.ts`**: provides `MODULES_ROOT`, the directory scanned for modules. It is also used to locate the output file.

## Notes
- The `--check` flag is documented in the header comment. This file doesn't parse it, so the handling is presumably inside `writeOrCheck`.
- The output sits one level above `MODULES_ROOT`.
- Don't edit the generated file by hand. Re-run `npm run regenerate` instead.
