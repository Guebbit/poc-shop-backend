---
source: src/modules/account/openapi.root.yaml
source_sha256: b7ff948a1af4b2d90e8f5caa6b80d51393d5956eb7d12d195c61630281640368
context_sha256: 659cc48641da87ab988fd42296ceaaec034a9aa0b1b3fe41af9c03fb203515d9
generated_at: 2026-12-19T11:14:01.150276+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/openapi.root.yaml

## Purpose
An OpenAPI fragment (not a full document) that declares what the `account` module contributes to the shared root contract. It adds session, OAuth provider and Terms version fields to `Config` (`GET /config`), and session activity to `AccountView` (`GET /account`). It lives inside the module, so it is removed along with the module.

## Key elements
- `x-extends`: an extension keyword that maps root schemas to the fragment schemas to merge into them.
  - `Config: [ConfigAccount]`
  - `AccountView: [AccountViewActivity]`
- `components.schemas.ConfigAccount`: required properties are `session`, `oauthProviders` and `termsVersion`.
  - `session`: a `$ref` to `SessionConfig` in `./openapi.yaml`.
  - `oauthProviders`: an array of strings. These are the registry names the deployment holds OAuth credentials for, such as `["google", "github"]`. The array is empty when none are configured.
  - `termsVersion`: a string naming which text of the Terms is in force (`1` by default). An account stores the version it accepted next to the date (`User.termsVersion`).
- `components.schemas.AccountViewActivity`: requires `activity`, a `$ref` to `SessionActivity` in `./openapi.yaml`.

## Relationships
- `src/modules/account/openapi.yaml`: the module's own contract. This fragment references its `SessionConfig` and `SessionActivity` schemas through `$ref`s.

## Notes
- The file is merged into the root contract by a bundler, according to its header comment. It is not a standalone document.
- The `$ref`s are relative (`./openapi.yaml#/...`), so they resolve against this module's directory.
- `ConfigAccount` and `AccountViewActivity` only make sense when merged into `Config` and `AccountView`.
