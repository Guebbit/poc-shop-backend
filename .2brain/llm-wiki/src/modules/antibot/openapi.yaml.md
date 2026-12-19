---
source: src/modules/antibot/openapi.yaml
source_sha256: a322b751cad1cdc9e0fe88013800de407029c0b04321ff5b3867759901f36d07
<<<<<<< HEAD
context_sha256: e7633d8fa573f7e17b8466f24dc62516efd6944082d4723342560ef8f990af9a
generated_at: 2026-12-14T12:06:24.513730+00:00
=======
context_sha256: 5fc8a6700ca9da29a91773c603397baac0ba67a8b80c004824af172c8219a0e6
generated_at: 2026-12-19T06:20:34.483432+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/antibot/openapi.yaml

## Purpose
<<<<<<< HEAD
OpenAPI 3.1 module contract for the antibot module. It declares the human-check challenge endpoint and the schemas the module owns. These include `AntibotConfig`, which `GET /config` publishes.

## Key elements
- **Tag `Antibot`** (`x-family: Core`): the tag the module's operations file themselves under.
- **`x-error-codes`**: declares `ANTIBOT_NO_CHALLENGE` (404, "No challenge is currently active for this session.").
- **`GET /antibot/challenge`** (`getAntibotChallenge`):
  - Declares `security: []`, so no auth is required.
  - Only a self-hosted provider (`altcha`) issues a challenge. The default `none` and vendor-hosted providers answer 404, which the description calls a truthful statement about the deployment rather than an error.
  - It returns `AntibotChallenge` on 200. The 404 reuses the shared `NotFound` response and maps to `ANTIBOT_NO_CHALLENGE`.
- **`AntibotConfig`**: the fields are `provider`, `parameters` and `rungs`.
  - `provider` is the active implementation's name. `none` means no challenge is required, so the client sends no token.
  - `parameters` is a string map the client needs to render the widget, such as a site key or script URL. It is public and empty for `none`.
  - `rungs` is an `AntibotRungs`.
- **`AntibotRungs`**: a status summary of every rung on the deployment.
  - `identityBudgets` is a boolean. It is always `true` (rung 1), with no off switch.
  - `emailPolicy` is one of `off`, `disposable` or `mx` (rung 2, `NODE_ANTIBOT_EMAIL_POLICY`). `off` is the default and never refuses an address.
- **`AntibotChallenge`**: ALTCHA's challenge shape. It has `parameters` and an HMAC `signature` proving this server issued them.
- **`AntibotChallengeParameters`**: what the solver needs to derive the key.
  - Required: `algorithm`, `nonce`, `salt`, `cost`, `keyLength`, `keyPrefix`.
  - Optional: `keySignature`, `memoryCost`, `parallelism`, `expiresAt` (unix seconds).

## Relationships
- `shared/contracts/openapi.root.yaml`: the 404 response `$ref`s `components/responses/NotFound` in this file, via a relative path.
- `src/modules/antibot/openapi.root.yaml`: the module's root spec, a sibling of this file. This file's `$ref`s and error-code declarations are not shown to depend on it, so the exact link (likely assembly or merging of the module contract) is not visible here.

## Notes
- All object schemas set `additionalProperties: false`, except `AntibotConfig.parameters`, which is a string-to-string map.
- `AntibotChallenge` is deliberately typed to ALTCHA's shape rather than left free-form. Adding another self-hosted provider would change this schema.
- Clients should pass the challenge to the provider's widget verbatim.
- The `rungs` object reports every rung's status in one place, so clients don't have to query each rung separately.
=======
OpenAPI 3.1.0 contract for the antibot module (version `0.1.0`). It describes the human-check challenge that a protected form requests before submitting. It also declares the schemas the module owns, including `AntibotConfig`, which `GET /config` publishes.

## Key elements
- **Tag `Antibot`** (`x-family: Core`): groups the module's operations.
- **`x-error-codes`**: `ANTIBOT_NO_CHALLENGE` (404), meaning no challenge is active for the session.
- **`GET /antibot/challenge`** (`getAntibotChallenge`, `security: []`):
  - Returns an `AntibotChallenge` (200) from a self-hosted provider.
  - Only a self-hosted provider (`altcha`) issues a challenge. The default `none` and any vendor-hosted provider answer 404.
  - The 404 response references the shared `NotFound` response and is tagged `ANTIBOT_NO_CHALLENGE`.
- **`AntibotConfig`**: has `provider`, `parameters` and `rungs`, all required.
  - `provider` is the active implementation's name. `none` means send no token.
  - `parameters` is a string map of what the client needs to render the widget, such as a site key or script URL. It is empty for `none` and is public.
  - `rungs` is an `AntibotRungs`.
- **`AntibotRungs`**: reports the status of every rung.
  - `identityBudgets` is a boolean that is always `true` (rung 1).
  - `emailPolicy` is one of `off`, `disposable` or `mx` (rung 2). It is set by `NODE_ANTIBOT_EMAIL_POLICY`, and `off` is the default.
- **`AntibotChallenge`**: `parameters` plus an HMAC `signature`. It uses ALTCHA's challenge shape, which is the only self-hosted provider shipped.
- **`AntibotChallengeParameters`**:
  - Required fields are `algorithm`, `nonce`, `salt`, `cost`, `keyLength` and `keyPrefix`.
  - Optional fields are `keySignature`, `memoryCost`, `parallelism` and `expiresAt` (Unix seconds).

## Relationships
- `src/modules/antibot/openapi.root.yaml`: the sibling root contract file in the same module directory.
- `src/modules/antibot/module.ts`: the module implementation that this contract describes.

## Notes
- All schemas use `additionalProperties: false`, except the `parameters` map in `AntibotConfig`, which is a free string-to-string map.
- The challenge is typed on purpose: a different self-hosted provider would change `AntibotChallenge`.
- A 404 from `/antibot/challenge` reports the deployment's configuration and is not a fault. Clients should pass a returned challenge to the provider's widget verbatim.
>>>>>>> core
