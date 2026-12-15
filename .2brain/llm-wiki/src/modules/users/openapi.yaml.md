---
source: src/modules/users/openapi.yaml
source_sha256: c50dcde30d6f3fb6e6b5896a294e3f65069a657b1c32bcd632febdfc8bb68876
context_sha256: a179aa36dd4d451063f8cf920cc0accd8a55b0565cd0cf18cdd86515b4b32ee9
generated_at: 2026-12-14T14:36:34.274257+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (v0.1.0) for the `users` module. It defines the module's admin-facing user-account endpoints and its schemas. It also declares module-level extension metadata that a bundler consumes when assembling the full API contract.

## Key elements
- **`x-error-codes`** (top level): module-specific 409 codes: `USER_NOT_DELETED`, `USER_ERASURE_DUE`, `USER_ALREADY_ACTIVE`, `USER_ALREADY_INACTIVE`, `USER_ROLE_ALREADY_ASSIGNED`, `USER_ROLE_NOT_ASSIGNED`. Each has a status and a description tied to restore, activate, deactivate, assign-role and revoke-role.
- **`tags`**: a single `Users` tag with `x-family: Core`.
- **`x-personal-data`**: this module's `signInMethods` section of the `POST /account/export` response. It references `#/components/schemas/ExportSignInMethods`, and the bundler adds it to `AccountExportResponse`.
- **`/users`**:
  - `GET listUsers`: paginated list with page, page-size, `sort` (`UserSort`, JSON:API style comma-separated with `-` for descending), text, id, `email`, `username`, `active` and `deleted` (`exclude`/`only`/`include`) filters. It returns `UsersResponse`.
  - `POST createUser`: takes JSON or multipart (`CreateUserRequest` / `CreateUserRequestMultipart`) and returns 201 with a `Location` header and a `User`. It has no password field. The owner is mailed a link to choose their own password.
- **`/users/{id}`**:
  - `GET getUserById`: returns a `User`.
  - `PUT replaceUserById`: full replacement (RFC 9110). Omitted optional fields are cleared. Credentials and image are outside the representation.
  - `PATCH updateUserById`: RFC 7396 merge. It accepts `application/json`, `application/merge-patch+json` and multipart.
  - Further operations on this path, and the rest of the file, are not visible in this excerpt.
- Operations use `bearerAuth` and `apiKeyAuth` with scopes such as `read:User`, `create:User` and `update:User`.

## Relationships
- `src/modules/users/authorization.yaml` is a sibling contract file in the same module. This file does not reference it in the visible content, so how the two interact isn't shown here.

## Notes
- Shared parameters, responses and schemas (for example `PageParam`, `IdPathParam`, `Unauthorized`, `User`) are pulled in by `$ref` from a shared root contract outside this module. Module-local schemas (`UserSort`, `UsersResponse`, the create/replace/update request schemas, `ExportSignInMethods`) are referenced under `#/components/schemas`.
- `x-versioned` on a path tells the bundler to add concurrency headers. On `/users` it adds `ETag` and `Content-Location` to 2xx answers of `post`. On `/users/{id}` it adds an `If-Match` parameter and a 412 response to `put`, `patch` and `delete`, plus `ETag` on the 200s. The 412 and `If-Match` are therefore not written out in the operations.
- Per-operation `x-error-codes` map an HTTP status to named codes, for example `REAUTH_REQUIRED` on 401 and `ROLE_MANAGEMENT_REQUIRED` on 403. Those codes are not defined in this file's visible portion.
- `x-cache: private-no-cache` marks the GETs.
- Comments note that the `uploadLimiter` rate limiter fronts the upload-capable routes (see `routes.ts`), which is why they declare 429.
- `GET /users/{id}` is documented as equivalent to `GET /users?id={id}`.
- The `deleted` filter is admin-effective. A caller who cannot see deleted rows gets an empty page for `only`.
