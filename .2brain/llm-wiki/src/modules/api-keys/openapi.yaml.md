---
source: src/modules/api-keys/openapi.yaml
source_sha256: 7909b55a8b9c7db34fb891a28dfe789a78c9716f17087303b9d5c2e02fefaad2
context_sha256: 0d7cbe7412c04465877297d7173a3b78541b8b723fb632da8ebbbb604b1d4cab
generated_at: 2026-12-19T11:20:39.933914+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the `api-keys` module. It defines the endpoints for listing, minting, reading and revoking machine-to-machine credentials (`sk_<prefix>_<secret>`), along with the schemas only this module uses. It also declares the module's section of the account data export.

## Key elements
- **Tag `ApiKeys`** (`x-family: Core`): groups all of this module's operations.
- **`x-personal-data.apiKeys`**: an array of `ExportApiKey`. The bundler adds it to `AccountExportResponse` for `POST /account/export`, and removing the module removes the section. It carries metadata only, with no `hash`.
- **`GET /api-keys`** (`listApiKeys`, `read:ApiKey`): paginated with the shared `PageParam` and `PageSizeParam`. It takes an optional `sort` query parameter (`ApiKeySort`, comma-separated, form style, not exploded). It returns `ApiKeysResponse` and never returns a secret.
- **`POST /api-keys`** (`createApiKey`, `create:ApiKey`): takes `CreateApiKeyRequest` and returns `201 ApiKeyCreated` with a `Location` header. This is the only response that ever carries the plaintext secret.
- **`GET /api-keys/{id}`** (`getApiKey`, `read:ApiKey`): returns an `ApiKey`. A key from another tenant, an unknown id and a malformed id all give the same 404.
- **`DELETE /api-keys/{id}`** (`revokeApiKey`, `delete:ApiKey`): returns 204. Revocation is a soft state change that stamps `revokedAt`, takes effect immediately, and keeps the row and its audit history.
- **Schemas**:
  - `ApiKeySort`: an array of 1–3 values from `createdAt`, `expiresAt` and `lastUsedAt`, each with an optional `-` prefix for descending.
  - `ApiKeyStatus`: `active`, `expired`, `revoked` or `suspended`.
  - `ApiKey`: the full read model, with `additionalProperties: false`.
  - `ApiKeyActions`: `{revoke: boolean}`, decided per caller.
  - `ExportApiKey`: the `ApiKey` shape without `actions`.
  - More schemas follow, including those referenced above (`ApiKeysResponse`, `CreateApiKeyRequest`, `ApiKeyCreated`).

## Relationships
- **Neighbors** (`src/modules/antibot/openapi.root.yaml`, `src/modules/api-keys/alerts.yaml`, `src/modules/api-keys/authorization.yaml`, `src/modules/audit-logs/openapi.yaml`): none of them is referenced directly in the visible content. Both `alerts.yaml` and `authorization.yaml` sit in the same module directory, and the permission strings used in `security` (`read:ApiKey`, `create:ApiKey`, `delete:ApiKey`) presumably correspond to the authorization definitions. The file's text doesn't confirm that.
- Shared parameters, responses, headers and the `Id` schema (`PageParam`, `PageSizeParam`, `IdPathParam`, `Unauthorized`, `Forbidden`, `NotFound`, `ValidationError`, `NoContent`, `Location`) are referenced from a shared root contract outside this module through relative `$ref`s.

## Notes
- **Permission floor:** `permissions` on mint must be a non-empty subset of the minting caller's currently held tenant permissions. The floor is re-checked on every request the key makes, not just at mint time. `ApiKey.permissions` is only the snapshot taken at mint time.
- **Refused permissions:** a permission is refused with 422 if it demands a freshly proved session. It is also refused if its routes are session-only, such as `read:Stats`, the inbox, or the key list itself.
- **Fresh session:** minting needs a critically fresh session (`401 REAUTH_REQUIRED`).
- **Expiry:** `expiresAt` is required, must be in the future, and can be at most one year ahead.
- **Suspension:** keys whose minter is banned, soft-deleted or erased are refused with 401 and have status `suspended`. They recover on unban or restore. Status is checked in the order revoked, expired, suspended, so a revoked key never reads as `suspended`.
- **Automatic revocation:** the minter is mailed on creation. A person's keys are revoked when they log out everywhere, reset their password or report an email change as not theirs. A staff member's keys are revoked when they lose their last authenticator app.
- **Empty `x-error-codes`:** `createApiKey` has an `x-error-codes:` key with no value.
- **`actions.revoke`:** it is false when the caller lacks `delete:ApiKey`, or when the key is already revoked.
