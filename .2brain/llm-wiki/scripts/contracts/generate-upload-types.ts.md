---
source: scripts/contracts/generate-upload-types.ts
source_sha256: 5d53aa46961a56ea031d8686e3a6672267ccabc759e61362c13de1535d97647c
context_sha256: 995abe628e3d862e96749604af50b6d3b1b1fd9a360101fc201022927f1ec68c
generated_at: 2026-12-19T10:40:17.953968+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-upload-types.ts

## Purpose
A `tsx` script that reads the bundled `openapi.yaml` and generates a TypeScript file listing the accepted upload media types. The backend's `fileFilter` and the frontend's file picker both read that file, so the contract is the single place the list is written. The output goes beside the backend's other generated contract files under `api.generated/`. The frontend keeps its own copy of this script, which writes under its `contracts/` folder.

## Key elements
- **`INPUT`**: the bundled `openapi.yaml` at the repo root.
- **`ROOT_CONTRACT`**: `shared/contracts/openapi.root.yaml`. It declares `x-image-upload-types`.
- **`OUTPUT`**: the destination path, taken from the required `--out` argument through `requiredPath('out', REPO_ROOT)`.
- **`document`**: the parsed `openapi.yaml`, typed as the slice this file reads (`OpenApiDocument` / `MediaType`).
- **`rootTypes()`**: reads `x-image-upload-types` from the root contract. It throws if the value is missing, not an array, or empty.
- **`declared`**: a `Map` from each distinct `multipart/form-data` `encoding.imageUpload.contentType` to the `METHOD route` operations that declare it.
- **Disagreement check**: if `declared` holds more than one distinct value, the script lists them with their operations on stderr and exits 1.
- **`accepted` / `types`**: `accepted` is the single declared contentType string. If no operation declares one, it is the root list joined with `, `. `types` is `accepted` split on commas and trimmed.
- **`output`**: the generated file's text. It has a "DO NOT EDIT" header, `ACCEPTED_UPLOAD_TYPES` (a JSON-stringified array `as const`) and the `AcceptedUploadType` union type.
- The script ends by calling `writeOrCheck(OUTPUT, output, 'openapi.yaml')`.

## Relationships
- `scripts/cli.ts`: supplies `requiredPath`, which resolves the `--out` argument.
- `scripts/contracts/generated-file.ts`: supplies `writeOrCheck`, which writes the file. Under `--check` it writes nothing and exits 1 on a mismatch.
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`, which anchors the paths to the contract files and `--out`.

## Notes
- The header in the generated file says to regenerate with `npm run gen:api`.
- The whole API shares one list. Upload bodies that declare different content types are an error.
- A build with no upload route has no body to read the list from. It falls back to the root contract's `x-image-upload-types`, because the infrastructure's `fileFilter` and signature table exist with or without a module.
- The script runs its logic at import time. It has no exported functions.
- Usage: `tsx scripts/contracts/generate-upload-types.ts --out <path> [--check]`
