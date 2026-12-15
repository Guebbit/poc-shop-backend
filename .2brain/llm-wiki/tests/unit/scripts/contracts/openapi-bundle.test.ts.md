---
source: tests/unit/scripts/contracts/openapi-bundle.test.ts
source_sha256: 75f582c42661689f49dcf4877eabfccbac0f7cbcb3d4c7e10dc302f7615c27ae
context_sha256: ada01289bc52109c643cee77c4bc8cbb76cb9dd490ea18812059098b64bc9fd1
generated_at: 2026-12-14T16:40:24.108162+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/openapi-bundle.test.ts

## Purpose
Unit tests for the post-bundle transformation steps exported by `scripts/contracts/openapi-bundle.ts`. Each step is driven with a tiny hand-built `OpenApiDocument` rather than the real `openapi.yaml`, so the tests verify the merge and stamping rules themselves, not any particular operation's current contents.

## Key elements
- **`bundle` / `parsedResult`**: helpers that build a minimal document with an `x-app-level-responses` block (429 for `all`, 400 for `requestBody`, 415 for `requestBodyOrBodyless`) and run `withAppLevelResponses` on it.
- **`describe('withAppLevelResponses')`**:
  - Merges 429 into every operation, and 400 only into operations that declare a `requestBody`.
  - Gives a bodyless DELETE a 415 that a bodyless GET does not get.
  - Never overwrites a response the operation already declares itself.
  - Leaves non-operation path-item fields (e.g. `parameters`) untouched.
  - Deletes the `x-app-level-responses` key from the result.
  - Throws if the root has no `x-app-level-responses`.
- **`describe('withModuleStamps')`**:
  - Sets `x-module` on every operation of a path the map assigns to a module.
  - Leaves unmapped paths (e.g. a `system` path) unstamped.
  - Leaves non-operation fields untouched.
- **`describe('isErrorCodeEntry')`**:
  - Accepts entries with `status` and `description`, optionally with `scope: 'app'`.
  - Refuses a missing status, a missing description, or an unknown scope.
- **`describe('withErrorCodes')`**:
  - Publishes the collected catalogue as `x-error-codes`, with keys sorted.
  - Throws (`/ErrorItem/`) when `components.schemas.ErrorItem` is missing.
- **`describe('withVersionedResources')`** (driven via the `versionedPath` and `run` helpers):
  - Adds an `ETag` header to a listed read's 200 and a listed PATCH's 200.
  - Appends the `IfMatchHeader` parameter after the operation's own parameters, and adds a 412, on a listed write.
  - Gives a listed DELETE the precondition (412) but no ETag.
  - Leaves unlisted operations untouched.
  - Throws for a listed method the path does not declare, or for a method that is not a read, write or post.
  - A listed `post` gets `ETag` and `Content-Location` on its 2xx responses and no `If-Match` or 412.
- `checkOperationErrorCodes` and `withNotModified` are imported, but their tests are not in the visible portion of the file.

## Relationships
- Imports `withAppLevelResponses`, `withModuleStamps`, `withErrorCodes`, `isErrorCodeEntry`, `withVersionedResources`, `checkOperationErrorCodes` and `withNotModified` from `scripts/contracts/openapi-bundle.ts`, which is the code under test.
- Uses the `OpenApiDocument` type from `scripts/contracts/openapi-document.ts` to type the fixture documents.
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to cast partial object literals to `OpenApiDocument`.

## Notes
- The fixtures are deliberately partial. `asStub` is what lets them skip the full document shape.
- The steps mutate the document in place. The helpers call the step and then return the same document for assertions.
- The `withAppLevelResponses` tests explain that the non-operation fields (`parameters`, `summary`) are skipped because they are not in `OPERATION_METHODS`.
