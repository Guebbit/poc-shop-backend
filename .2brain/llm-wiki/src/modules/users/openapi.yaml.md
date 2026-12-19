---
source: src/modules/users/openapi.yaml
source_sha256: c50dcde30d6f3fb6e6b5896a294e3f65069a657b1c32bcd632febdfc8bb68876
context_sha256: fac34528c98d32df9c03a6fe020f9b801395bd190b3c9599c33b442c214f3ac0
generated_at: 2026-12-19T12:22:47.040530+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/openapi.yaml

## Purpose
OpenAPI 3.1 contract (v0.1.0) for the users module. It defines the HTTP operations for administering user accounts and their roles, plus module-specific error codes and the module's contribution to the account data export. Shared building blocks live in the root contract and are pulled in by `$ref`.

## Key elements
- **`x-error-codes`** (top level): module-specific 409 codes:
  - `USER_NOT_DELETED`
  - `USER_ERASURE_DUE`
  - `USER_ALREADY_ACTIVE`
  - `USER_ALREADY_INACTIVE`
  - `USER_ROLE_ALREADY_ASSIGNED`
  - `USER_ROLE_NOT_ASSIGNED`

  Their descriptions refer to restore, activate, deactivate, assign-role and revoke-role endpoints. Those endpoints are not in the visible part of the file.
- **`tags`**: a single `Users` tag, with `x-family: Core`.
- **`x-personal-data.signInMethods`**: this module's section of the `POST /account/export` response. It references `#/components/schemas/ExportSignInMethods`, and the bundler adds it to `AccountExportResponse`.
- **`/users`**:
  - `GET listUsers`: paginated and `private-no-cache`. Query filters are `sort` (JSON:API style, comma-separated, `-` for descending), text, id, `email`, `username` (max 50), `active` and `deleted` (`exclude` by default, `only`, or `include`).
  - `POST createUser`: takes JSON or multipart and returns 201 with a `Location` header. There is no password field. The owner is mailed a link to choose a password. An optional image upload is supported. It documents 401, 403, 409 (address taken), 422 and 429.
- **`/users/{id}`**:
  - `GET getUserById`: equivalent to `GET /users?id={id}`.
  - `PUT replaceUserById`: full replacement with RFC 9110 semantics.
  - `PATCH updateUserById`: RFC 7396 merge patch, accepts `application/merge-patch+json`.
  - More operations may follow.
- **Security**: operations accept `bearerAuth` or `apiKeyAuth` with scopes `read:User`, `create:User` or `update:User`.

## Relationships
- **`shared/contracts/openapi.root.yaml`**: supplies the shared parameters (`PageParam`, `PageSizeParam`, `TextParam`, `IdParam`, `IdPathParam`), schemas (`Email`, `DeletedFilter`, `User`), the `Location` header, and the standard responses (`Unauthorized`, `Forbidden`, `NotFound`, `Conflict`, `ValidationError`, `TooManyRequests`).
- **`src/modules/tasks/openapi.yaml`** and **`src/modules/users/asyncapi.domain-events.yaml`**: the visible content has no direct references to either.

## Notes
- **Bundler directives**:
  - `x-versioned` on `/users` (`[post]`) and `/users/{id}` (`[get, put, patch, delete]`) makes the bundler add `ETag` and `Content-Location` to the 2xx answers. On `/users/{id}` it also adds an `If-Match` parameter and a 412 to the listed writes.
  - The `x-personal-data` section is removed along with the module.
- **Error codes**: operation-level `x-error-codes` map statuses to codes. Examples are `REAUTH_REQUIRED` on 401 and `ROLE_MANAGEMENT_REQUIRED` on 403. The code definitions are not in this file's visible part.
- **Credentials and image**: `PUT` leaves `email` and `password` out of the representation, since the owner changes them through `/account`. For the image, an upload sets it, an explicit `imageUrl: null` clears it, and a `PUT` that never mentions it keeps it.
- **Rate limiting**: the 429 responses on create and replace come from `uploadLimiter`, which is applied in `routes.ts`.
- **Local schemas**: request and response schemas such as `UsersResponse`, `UserSort`, `CreateUserRequest` and `UpdateUserByIdRequest` are referenced from `#/components/schemas`.
