---
source: tests/support/images.ts
source_sha256: 4274c1a8b033709a791f44c8fc13301b8b2154a13ed3cd7ac088870bcbe06dd7
context_sha256: 104c076edf612e96a762631349a935618f3aafa643973979d650cf1bfe64fb2f
generated_at: 2026-12-14T16:01:44.085602+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/images.ts

## Purpose
Image fixtures for test suites that upload files through the real pipeline. It supplies a valid PNG buffer and the path of the directory the app serves files from, so tests don't hand-build either.

## Key elements
- `decodablePng()` — returns `Promise<Buffer>` containing a 4x4 RGB PNG (background rgb(10, 20, 30)) generated with `sharp`. The PNG is genuinely decodable, because with no broker an upload is digested inline and sharp must decode it. Random stub bytes would be refused.
- `publicDirectory()` — returns the absolute path (`path.resolve`) of `NODE_PUBLIC_PATH` from `currentEnvironment()`, i.e. the directory the app serves files from.

## Relationships
- Imports `currentEnvironment` from `src/infrastructure/config/store.ts` to read `NODE_PUBLIC_PATH`.
- Consumed by the upload-related suites in the neighbor list. These are `tests/integration/image-acl.test.ts`, `tests/integration/upload-claim.test.ts`, `tests/integration/upload-security.test.ts`, the products module's `multipart-write.test.ts` and `upload-claim.test.ts`, and the notes module's `api.contract.test.ts`.

## Notes
- `decodablePng()` is cheap, so suites call it in `beforeAll` instead of caching it.
- `publicDirectory()` uses a non-null assertion (`!`) on `NODE_PUBLIC_PATH`. Per the file's comment, a sandbox setup file (`tests/support/setup-file-sandbox.ts`) assigns the value before any test file's top-level code runs, so it is never actually unset. That setup file is referenced only in a comment, not imported.
