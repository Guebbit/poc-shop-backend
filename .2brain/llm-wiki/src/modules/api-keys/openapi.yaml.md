---
source: src/modules/api-keys/openapi.yaml
source_sha256: 7909b55a8b9c7db34fb891a28dfe789a78c9716f17087303b9d5c2e02fefaad2
context_sha256: 8675cf3aba532fe262af669c77d467963d9b1b977607ca1a43abceaad7819f9f
generated_at: 2026-12-14T12:08:51.299779+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the `api-keys` module (version `0.1.0`). It defines the endpoints for listing, minting, fetching and revoking machine-to-machine credentials, along with the schemas only this module uses. It also declares this module's section of the account data export.

## Key elements
- **Tag `ApiKeys`** (`x-family: Core`): groups all of the module's operations.
- **`GET /api-keys`** (`listApiKeys`): lists the tenant's keys. It needs `read:ApiKey`. It takes the shared `PageParam` and `PageSizeParam` plus a `sort` query parameter (`ApiKeySort`). Responses are 200 (`ApiKeysResponse`), 401, 403 and 422. It never returns a secret.
- **`POST /api-keys`** (`createApiKey`): mints an `sk_<prefix>_<secret>` credential. It needs `create:ApiKey`. The request body is `CreateApiKeyRequest` and the 201 response is `ApiKeyCreated`, with a `Location` header. This is the only response that carries the plaintext secret.
- **`GET /api-keys/{id}`** (`getApiKey`): returns one key as `ApiKey`. It needs `read:ApiKey`. A key from another tenant, an unknown id and a malformed id all return the same 404.
- **`DELETE /api-keys/{id}`** (`revokeApiKey`): revokes a key. It needs `delete:ApiKey` and returns 204. Revocation is a soft state change: `revokedAt` is stamped, the row and its audit history stay readable, and it takes effect immediately.
- **`x-personal-data.apiKeys`**: the module's section of the `POST /account/export` response. It is an array of `ExportApiKey`.
- **Schemas** (visible in the part of the file shown):
  - `ApiKeySort`: an array of 1–3 entries from `createdAt`, `expiresAt` and `lastUsedAt`, each with an optional `-` prefix for descending.
  - `ApiKeyStatus`: one of `active`, `expired`, `revoked` or `suspended`.
  - `ApiKey`: the full key view. It includes `publicPrefix`, `permissions`, the timestamps and `actions`.
  - `ApiKeyActions`: a per-caller `revoke` boolean.
  - `ExportApiKey`: the same fields as `ApiKey` without `actions`.

## Relationships
- **`shared/contracts/openapi.root.yaml`**: this file uses it through relative `$ref`s (`../../../shared/contracts/...`). It takes the `PageParam`, `PageSizeParam` and `IdPathParam` parameters, the `Unauthorized`, `Forbidden`, `ValidationError`, `NotFound` and `NoContent` responses, the `Location` header, and the `Id` schema from there.
- **`src/modules/api-keys/authorization.yaml`**: no reference to it appears in the visible content. The `bearerAuth` scopes used here (`read:ApiKey`, `create:ApiKey`, `delete:ApiKey`) are in the `<action>:<Subject>` form that the `permissions` field describes.

## Notes
- **Account export**: a comment in the file says the account export bundler adds `x-personal-data.apiKeys` to `AccountExportResponse`, so removing the module removes that section.
- **Permission floor on minting**: `permissions` must be a non-empty subset of the caller's own current tenant permissions. The server re-checks that floor on every request the key makes. The `permissions` value on a key is only the snapshot taken at mint time.
- **Refused permissions**: 422 also rejects permissions that need a freshly proved session and permissions whose routes are session-only (for example `read:Stats` and the key list itself).
- **Fresh session and expiry**: minting needs a critically fresh session, otherwise it returns `401 REAUTH_REQUIRED`. `expiresAt` is required, must be in the future and at most one year ahead.
- **Suspended status**: `suspended` means the minter is banned, soft-deleted or erased. The key is refused with 401 and comes back if they do. `revoked` and `expired` are final and are checked before `suspended`.
- **Automatic revocation**: keys a person minted are revoked when they log out everywhere, reset their password or report an email change as not theirs. A staff member's keys are revoked when they lose their last authenticator app. The minter is mailed when a key is created.
- **Export contents**: the export is metadata only. It has no `hash` and no `actions`.
- **Empty `x-error-codes`**: `createApiKey` has an `x-error-codes:` key with no value.
- **Schemas**: they use `additionalProperties: false`.
