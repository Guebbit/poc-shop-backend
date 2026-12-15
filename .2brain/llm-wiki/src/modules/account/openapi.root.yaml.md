---
source: src/modules/account/openapi.root.yaml
generated_at: 2026-12-15T06:09:08.580197+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/openapi.root.yaml

## Purpose
An OpenAPI fragment (not a standalone document) that declares what the `account` module contributes to the shared root contract. It adds account-related fields to `Config` (returned by `GET /config`) and `AccountView` (returned by `GET /account`). The bundler merges it into the root, and it is removed together with the module.

## Key elements
- `x-extends`: maps the target schemas to the extension schemas to merge into them:
  - `Config` → `ConfigAccount`
  - `AccountView` → `AccountViewActivity`
- `components.schemas.ConfigAccount`: adds three required properties to `Config`:
  - `session`: a `$ref` to `SessionConfig`.
  - `oauthProviders`: an array of strings. These are the registry names this deployment holds OAuth credentials for, such as `["google", "github"]`. The array is empty when none are configured.
  - `termsVersion`: a string naming which text of the Terms is in force (`1` by default). An account stores the version it accepted next to the date, as `User.termsVersion`.
- `components.schemas.AccountViewActivity`: adds one required property to `AccountView`:
  - `activity`: a `$ref` to `SessionActivity`.

## Relationships
- `src/modules/account/openapi.yaml` is the graph neighbor. This file points into it with `$ref`s to `SessionConfig` and `SessionActivity` (`./openapi.yaml#/components/schemas/...`), so those two schemas are defined there.

## Notes
- The merge uses `x-properties-from`, which is handled in `scripts/contracts/openapi-extensions.ts`. The header comment names this as the mechanism, but the merge logic is not in this file.
- The `$ref`s are relative to this file's directory, so they point at the module's own `openapi.yaml`.
- `Config` and `AccountView` are not defined here. Only the extension schemas are.
