---
source: scripts/contracts/generate-upload-types.ts
<<<<<<< HEAD
source_sha256: 5d53aa46961a56ea031d8686e3a6672267ccabc759e61362c13de1535d97647c
context_sha256: 995abe628e3d862e96749604af50b6d3b1b1fd9a360101fc201022927f1ec68c
generated_at: 2026-12-15T05:57:31.570180+00:00
=======
generated_at: 2026-12-19T06:03:35.801697+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-upload-types.ts

## Purpose
<<<<<<< HEAD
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
=======
A `tsx` script that generates the list of accepted image upload media types from the bundled `openapi.yaml`. Each multipart `imageUpload` part declares `encoding.imageUpload.contentType`, which the bundler stamps from the root contract's `x-image-upload-types`. The backend's `fileFilter` and the frontend's file picker both read the generated file, so the contract is the only place the list is written.

## Key elements
- **`ROOT_CONTRACT`**: path to `shared/contracts/openapi.root.yaml`, the root declaration of `x-image-upload-types`.
- **`INPUT`**: path to the bundled `openapi.yaml` at the repo root.
- **`OUTPUT`**: absolute output path, taken from the required `--out` argument.
- **`document`**: the parsed `openapi.yaml`, typed as the narrow `OpenApiDocument` and `MediaType` slices.
- **`rootTypes()`**: reads `x-image-upload-types` from the root contract. It throws if the value is missing, not an array, or empty.
- **`declared`**: a `Map` from each distinct `imageUpload` contentType to the operations (`METHOD /route`) that declare it. It is filled by scanning every operation's `multipart/form-data` request body.
- **`accepted` / `types`**: the contentType string, split on commas and trimmed into an array.
- **`output`**: the generated TypeScript text. It exports `ACCEPTED_UPLOAD_TYPES` (a `const` array) and the `AcceptedUploadType` union type.

## Relationships
- `scripts/cli.ts`: supplies `requiredPath('out', REPO_ROOT)` to resolve the `--out` argument.
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`, which anchors the input, root contract and output paths.
- `scripts/contracts/generated-file.ts`: supplies `writeOrCheck(OUTPUT, output, 'openapi.yaml')`. It writes the file, or under `--check` compares it with what is on disk.

## Notes
- If upload bodies declare more than one distinct contentType, the script prints the disagreeing types and their operations, then exits 1. The API has one list.
- If no operation declares an upload (no module serves one), the list comes from the root contract's `x-image-upload-types`, joined with `, ` the way the bundler does. The `fileFilter` and signature table exist with or without a module.
- Usage: `tsx scripts/contracts/generate-upload-types.ts --out <path> [--check]`. `--check` writes nothing and exits 1 on a mismatch.
- The output goes beside the backend's other generated files under `api.generated/`. The frontend keeps its own copy of this script, which writes under its `contracts/` folder.
- The generated file's header says it comes from `npm run gen:api` and must not be edited by hand.
- The script runs at module top level and has side effects on import, because it reads files and may call `process.exit`.
>>>>>>> core
