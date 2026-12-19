---
source: src/modules/antibot/openapi.yaml
generated_at: 2026-12-19T11:19:56.794667+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/antibot/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract for the antibot module (version `0.1.0`). It declares the module's single HTTP operation, its error code, and the schemas it owns. These cover the human-check challenge a protected form requests before submitting, and the antibot status that `GET /config` publishes.

## Key elements
- **Tag `Antibot`** (`x-family: Core`): groups the module's operations.
- **`GET /antibot/challenge`** (`getAntibotChallenge`): fetches work from a self-hosted provider (`altcha`). It needs no auth (`security: []`). It returns `200` with an `AntibotChallenge`, or `404`. The `none` provider and vendor-hosted providers also answer 404, and the description calls that a truthful statement about the deployment rather than an error.
- **`x-error-codes`**: `ANTIBOT_NO_CHALLENGE` (404, "No challenge is currently active for this session"), mapped to the operation's 404.
- **`AntibotConfig`**: `provider` (active implementation name, `none` by default, meaning send no token), `parameters` (string map the client needs to render the widget, such as a site key or script URL; empty for `none`; public), and `rungs`.
- **`AntibotRungs`**: reports the status of every rung:
  - `identityBudgets`: boolean, always `true` (rung 1, no off switch).
  - `emailPolicy`: one of `off`, `disposable` or `mx` (rung 2, set by `NODE_ANTIBOT_EMAIL_POLICY`). `off` is the default and never refuses an address.
- **`AntibotChallenge`**: ALTCHA's challenge shape, made up of `parameters` and an HMAC `signature` proving this server issued them.
- **`AntibotChallengeParameters`**: `algorithm`, `nonce`, `salt`, `cost`, `keyLength` and `keyPrefix` are required. `keySignature`, `memoryCost`, `parallelism` and `expiresAt` (Unix seconds) are optional.

## Relationships
- **`openapi.root.yaml`** (in `src/modules/antibot/`): the 404 response is a `$ref` to `NotFound` under `components/responses` in a root contract file (`../../../shared/contracts/openapi.root.yaml`). This file is therefore designed to be merged with or validated alongside a root contract.
- **`module.ts`**: this is the module's code-side counterpart. The file only declares the contract and doesn't show how the code implements it.

## Notes
- Every object schema sets `additionalProperties: false`, except the `parameters` string map in `AntibotConfig`.
- `AntibotChallenge` is deliberately typed rather than free-form. The description says that adding another self-hosted provider would change this schema. Clients should still pass the challenge verbatim to the provider's widget.
- `AntibotConfig` is defined here, but no path in this file returns it. It is published via `GET /config`, which is declared elsewhere.
