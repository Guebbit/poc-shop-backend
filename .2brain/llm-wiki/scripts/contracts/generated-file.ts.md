---
source: scripts/contracts/generated-file.ts
source_sha256: 0cbe46a0bb13875dae7955225df363add9f4a13aae2a741a534e0488630a24e2
context_sha256: 634c4fa89bb4ba4a81001f3943a2838e3a4a9b56c5e8ce603c93c3a26531376a
generated_at: 2026-12-14T10:18:09.039734+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generated-file.ts

## Purpose
Shared helper that provides the "write-or-verify" tail every contract generator ends with. In normal mode it writes a generated file to disk. Under `--check` it compares the expected text with what is on disk and fails if they differ, so CI can detect stale generated output. The header marks it as a shared script, byte-identical in both repos of the pair.

## Key elements
- `writeOrCheck(output, text, label, fixCommand = 'npm run gen:api')`: the only export.
  - `output`: absolute path of the generated file.
  - `text`: the file's full expected contents.
  - `label`: what the file is generated from (for example `openapi.yaml`), used in messages.
  - `fixCommand`: the command named in the failure message.
  - **Write mode** (no `--check`): creates the parent directory recursively, writes the file as UTF-8, and logs `✓ Generated <path>`.
  - **Check mode** (`--check`): writes nothing. If the file exists and matches `text` exactly, it logs `✓ <path> is current with <label>`. Otherwise it logs an error with the fix command and a reminder to commit, then sets `process.exitCode = 1`.

## Relationships
- Imports `hasFlag` from `scripts/cli.ts` to detect the `--check` flag.
- The contract generators and bundlers listed as graph neighbors (`alert-rules-bundle.ts`, `authorization-bundle.ts`, `authorization-roles-bundle.ts`, `cookies-bundle.ts`, `frontend-links-bundle.ts`, `generate-asyncapi-types.ts`, `generate-error-codes.ts`, `generate-permission-vocabulary.ts`, `generate-redirect-query.ts`, `generate-request-content-types.ts`, `generate-shared-rule-schemas.ts`, `generate-upload-types.ts`, `personas-bundle.ts`) and `scripts/docs/generate-module-registry.ts` are its consumers. They build their output text and delegate the write/check step to `writeOrCheck`.

## Notes
- Failure is signalled through `process.exitCode` rather than `process.exit()`, so the message flushes before the process ends.
- `mkdirSync` is needed because `regenerate` writes some of these files before orval creates `api.generated/`.
- Comparison is an exact string match, so any difference in the generated text, including whitespace, counts as a mismatch.
- A missing file counts as a mismatch under `--check`.
