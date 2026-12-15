---
source: scripts/contracts/generate-upload-types.ts
source_sha256: 5d53aa46961a56ea031d8686e3a6672267ccabc759e61362c13de1535d97647c
context_sha256: 995abe628e3d862e96749604af50b6d3b1b1fd9a360101fc201022927f1ec68c
generated_at: 2026-12-15T05:57:31.570180+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-upload-types.ts

## Purpose
A `tsx` script that generates the list of accepted image-upload media types from the bundled `openapi.yaml`. The backend's `fileFilter` and the frontend's file picker both read the generated file, so the contract is the only place the list is written. The frontend keeps its own copy of this script, which writes under its `contracts/` folder.

## Key elements
- **`INPUT` / `ROOT_CONTRACT`**: `INPUT` is `openapi.yaml` at the repo root (the bundled contract). `ROOT_CONTRACT` is `shared/contracts/openapi.root.yaml`.
- **`OUTPUT`**: the target path, taken from the required `--out` argument via `requiredPath('out', REPO_ROOT)`.
- **`rootTypes()`**: reads `x-image-upload-types` from the root contract. It throws if the value is missing, not an array, or empty.
- **`declared` map**: walks every path and verb in `document.paths`. For each one it reads `requestBody.content['multipart/form-data'].encoding.imageUpload.contentType`. It maps each distinct contentType to the `METHOD route` operations that declare it.
- **Disagreement check**: if more than one distinct contentType is declared, the script prints each one with its operations to stderr and exits with code 1.
- **`accepted` / `types`**: `accepted` is the single declared contentType string. If no upload route exists, it is the root's list joined with `, `. `types` is `accepted` split on commas and trimmed.
- **Generated output**: a file with a "DO NOT EDIT" header. It exports `ACCEPTED_UPLOAD_TYPES` (a `as const` array) and the type `AcceptedUploadType`.
- **`writeOrCheck(OUTPUT, output, 'openapi.yaml')`**: writes the file, or under `--check` compares it with what is on disk.

## Relationships
- `scripts/cli.ts`: provides `requiredPath`, which resolves the `--out` argument.
- `scripts/contracts/generated-file.ts`: provides `writeOrCheck`, which writes the file or does the `--check` comparison. Per the header comment, `--check` writes nothing and exits 1 on a mismatch.
- `scripts/modules-on-disk.ts`: provides `REPO_ROOT`, which anchors the input, root contract and output paths.

## Notes
- Usage: `tsx scripts/contracts/generate-upload-types.ts --out <path> [--check]`. The header comment says the output sits beside the backend's other generated files under `api.generated/`, and the generated header names `npm run gen:api` as the regenerate command.
- The script reads and parses `openapi.yaml` at module load, so a missing or invalid input file fails immediately.
- With no upload route, the fallback to the root's list means the backend's `fileFilter` and signature table still get a list even when no module serves an upload.
- Only the `multipart/form-data` content type is inspected.
