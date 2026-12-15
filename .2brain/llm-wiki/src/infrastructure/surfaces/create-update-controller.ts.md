---
source: src/infrastructure/surfaces/create-update-controller.ts
source_sha256: 4b564cee2280acb812e13b3134325db5c8f23b965d0bb959f351bf8cac8680c2
context_sha256: f6978091ccf76aecd7098aeecff690cc5ab89df22afcf8fddfa0f576c44ad4bd
generated_at: 2026-12-14T11:18:26.769592+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/surfaces/create-update-controller.ts

## Purpose
Provides the shared update controller for resources that accept both PUT (replace) and PATCH (merge). Both verbs run one pipeline, and only the front of it differs. PUT validates against a replace schema and fills omitted clearable fields with `null`. PATCH validates against a patch schema as-is. In both cases `update(id, changes)` receives the result, where a value means `$set` and `null` means `$unset`.

## Key elements
- **`createUpdateController(spec)`** returns `{ replace, update }`, which are two named express handlers over one pipeline. `replace` is the PUT handler and `update` is the PATCH handler.
- **`createPatchController(spec)`** builds a PATCH-only handler, for resources where the body cannot be the whole record. It offers no PUT.
- **`clearableFields(schema)`** lists the field names whose schema accepts `null`. These are the fields a PUT clears by omission.
- **`UpdateIdSource`** is a union that says where the row id comes from. It is either a path param (`notFoundKey`, plus an optional `idParam` when the param is not `:id`) or a caller-supplied `idFrom(request)`.
- **`PatchControllerSpec`** has these fields:
  - `entity`
  - `versioned`
  - `patchSchema`
  - `input` (multipart string fields)
  - `update(id, changes, request)`
  - `present(row, request)`
- **`UpdateControllerSpec`** extends `PatchControllerSpec` with these fields:
  - `replaceSchema`
  - `completeReplace` (optional)
  - `keptWhenOmitted` (optional)
- **`pipelineOf` (internal)** builds the shared handler. The steps are:
  1. Resolve the id.
  2. Read and validate the body.
  3. Fill omitted fields with `null`.
  4. Optionally run `complete`.
  5. Call `update`, wrapped in `withIfMatch` when the resource is versioned.
  6. Send the refusal envelope or the presented row with status 200.

## Relationships
- `@infrastructure/http/controller` supplies `parseBody`, `refused`, `catchAs`, `namedHandler`, `operationName` and the `ServiceResult` type.
- `@infrastructure/http/request` supplies `readInput`. It is called with `surface: 'create'`, the body-only surface.
- `@infrastructure/http/ids` supplies `requireId`, which resolves path ids.
- `@infrastructure/http/preconditions` supplies `withIfMatch` and `setEtag`.
- `@infrastructure/http/response` supplies `successResponse`.
- `@infrastructure/object-guards` supplies `fillOmittedWithNull`.
- The module controllers call `createUpdateController` or `createPatchController` with an entity spec. They are `update-account`, `update-address`, `update-locale`, `update-note`, `update-order`, `update-product`, `update-user` and the webhooks `update-subscription`.
- `scripts/docs/generate-role-matrix.ts` is a graph neighbor. This file shows no direct interaction with it.

## Notes
- **Versioning:** When `versioned` is `false`, `If-Match` is ignored entirely, so the route never answers a `412` its contract does not declare.
- **ETag:** Only PATCH sets an `ETag` on the response. A PUT answers none, per RFC 9110 §9.3.4.
- **Null-clearing:** The module's `update` must turn `null` into `$unset` rather than storing `null`. The spec points to `clearedOrValue` for this.
- **`keptWhenOmitted`:** Fields listed here are excluded from the PUT fill, so omitting them keeps the stored value. An explicit `null` still clears them. Uploaded files such as `imageUrl` are the intended case.
- **Non-nullable fields:** A field that cannot be `null` is never cleared by omission. The PUT schema should mark such a field `required`, so omitting it is a 422.
- **Id handling:** A malformed path id is refused before the body is read. The check is `=== undefined`, so an `idFrom` result of `''` goes on to `update` and gets its 404.
- **Body parsing:** `readInput` uses the `create` surface so that a path param does not fail the body's strict schema.
- **Setup cost:** The replace fills are computed once per controller, not per request.
