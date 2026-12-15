---
source: scripts/fail-script.ts
source_sha256: 595849b90e2319360fe87522ed5404462230b236655e474cdd7fe75e4c5cde1b
context_sha256: 35b3a6bd9e4024b93653ce8765f9dc02df310cbea51d7ca1521128ab4f7f0aa2
generated_at: 2026-12-14T10:24:51.302979+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/fail-script.ts

## Purpose
A last-resort handler for a script's top-level promise: it reports what failed and sets a non-zero exit code. It lives in its own import-free file so that lightweight scripts, such as docs generators, can use it without loading the logger, config or Mongoose that `run-script.ts` pulls in.

## Key elements
- `failScript(error: unknown): void` is the only export. It calls `console.error('Script failed.', error)` and sets `process.exitCode = 1`. It does not call `process.exit()`.

## Relationships
The neighbor scripts are the ones that use it. They span `scripts/contracts/generate-shared-rule-schemas.ts`, the `scripts/docs/generate-*` generators, the mutation runners (`scripts/mutation/run-diff.ts`, `scripts/mutation/run-shards.ts`), `scripts/security/zammad-advisories.ts`, and `scripts/testing/run-prism-smoke-test.ts`. Each presumably ends with `main().catch(failScript)` instead of going through `runScript`. The file itself has no imports.

## Notes
- Intended usage, from the doc comment: `main().catch(failScript)`, for scripts that do not use `runScript`.
- It sets `process.exitCode` instead of exiting, so pending I/O and event-loop work can finish before the process ends with a failing status.
- Keep the file free of imports. That is the reason it exists as a separate module.
