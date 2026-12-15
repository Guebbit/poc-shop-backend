---
source: src/modules/account/openapi.root.yaml
generated_at: 2026-12-14T11:33:43.647328+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/openapi.root.yaml

## Purpose
An OpenAPI fragment (not a standalone document) holding what the `account` module adds to the root contract. It contributes the session, OAuth providers and Terms version to `Config` (`GET /config`), and the session activity to `AccountView` (`GET /account`). The bundler merges it into the root (`x-properties-from`, `scripts/contracts/openapi-extensions.ts`). It is deleted along with the module when the module is removed.

## Key elements
- `x-extends`: maps root schemas to the extension schemas merged into them: `Config` gets `ConfigAccount`, and `AccountView` gets `AccountViewActivity`.
- `ConfigAccount`: required `session`, `oauthProviders`, `termsVersion`.
  - `session`: `$ref` to `SessionConfig` in `openapi.yaml`.
  - `oauthProviders`: array of strings. These are registry names the deployment holds OAuth credentials for, such as `["google", "github"]`. The array is empty when none are configured.
  - `termsVersion`: string naming which text of the Terms is in force (`1` by default). An account stores the version it accepted beside the date (`User.termsVersion`).
- `AccountViewActivity`: required `activity`, a `$ref` to `SessionActivity` in `openapi.yaml`.

## Relationships
- `src/modules/account/openapi.yaml` is the graph neighbor. This file references `SessionConfig` and `SessionActivity` from it through relative `$ref`s (`./openapi.yaml#/components/schemas/...`).

## Notes
- Because it is a fragment, the schemas here are meant to be merged into the root rather than used on their own. The `$ref`s are relative to this file's location.
- Keeping the account-specific properties here means the root contract needs no account knowledge, and removing the module removes them cleanly.
