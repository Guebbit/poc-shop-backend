---
source: scripts/contracts/generate-upload-types.ts
generated_at: 2026-12-14T10:17:58.810629+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/generate-upload-types.ts

## Purpose
A `tsx` script that generates a TypeScript file exposing the accepted upload media types, read from the bundled `openapi.yaml`. Each multipart `imageUpload` part declares `encoding.imageUpload.contentType` (stamped by the bundler from the root's `x-image-upload-types`). The backend's `fileFilter` and the frontend's file picker both consume the generated result, so the contract is the single place the list is written.

## Key elements
- `INPUT` / `ROOT_CONTRACT` — absolute paths to `openapi.yaml` and `shared/contracts/openapi.root.yaml`, both resolved from `REPO_ROOT`.
- `OUTPUT` — target path from the required `--out` argument.
- `document` — the parsed bundled contract (YAML via the `yaml` package), typed as a narrow `OpenApiDocument` slice.
- `rootTypes()` — reads `x-image-upload-types` from the root contract. Throws if it is missing, not an array, or empty.
- `declared` — a `Map` from each distinct `multipart/form-data` `imageUpload` contentType to the `METHOD route` operations that name it.
- Disagreement check — if more than one distinct contentType is declared, it prints each type with its operations to stderr and exits 1.
- `accepted` / `types` — the single declared string, or the root list joined with `, ` when no upload route exists. It is then split on commas and trimmed.
- `output` — the generated file text. It exports `ACCEPTED_UPLOAD_TYPES` (a `as const` array) and the `AcceptedUploadType` union type, under a "GENERATED — do not edit" header.

## Relationships
- `scripts/cli.ts` — supplies `requiredPath('out', REPO_ROOT)`, which resolves the `--out` argument.
- `scripts/modules-on-disk.ts` — supplies `REPO_ROOT`, the base for the input and root-contract paths.
- `scripts/contracts/generated-file.ts` — supplies `writeOrCheck(OUTPUT, output, 'openapi.yaml')`. It writes the file, or under `--check` compares it with what is on disk and exits 1 on a mismatch.

## Notes
- Usage: `tsx scripts/contracts/generate-upload-types.ts --out <path> [--check]`. The generated header names `npm run gen:api` as the regeneration command.
- The whole API shares one list. Upload bodies that disagree are an error, not merged.
- With no upload route, the root's `x-image-upload-types` supplies the list, because the infrastructure's `fileFilter` and signature table exist with or without an upload module.
- The output goes beside the backend's other generated files under `api.generated/`. The frontend keeps its own copy of this script, which writes under its `contracts/` folder.
- All work happens at module top level on import, so the file runs as a script and is not meant to be imported.
