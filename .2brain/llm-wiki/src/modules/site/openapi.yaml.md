---
source: src/modules/site/openapi.yaml
source_sha256: f6ec1b82057446d0a894f2d8673efcac48853d660d4c1cc24c52f7f984e81ecc
context_sha256: b9a5a40b0056f58f532a34ec047dbd51098717a53622373b7644afa34c227edc
generated_at: 2026-12-19T12:12:30.562396+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/site/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the `site` module (version `0.1.0`). The module has no routes (`paths: {}`). It owns a single schema, `Operator`, which describes who runs the site. This is the provider identity a visitor is entitled to see before any sale or signup (e-Commerce Directive Art. 5(1), GDPR Art. 13(1)(a)).

## Key elements
- **`Operator`** is an object with `additionalProperties: false`.
  - Required: `legalName`, `street`, `city`, `zip`, `country`, `email`.
  - Optional: `vatNumber`, `tradeRegister`, `registrationNumber`, `phone`.
  - Each field is filled from a `NODE_LEGAL_*` environment variable: `NODE_LEGAL_NAME`, `NODE_LEGAL_VAT_NUMBER`, `NODE_LEGAL_TRADE_REGISTER`, `NODE_LEGAL_REGISTRATION_NUMBER`, `NODE_LEGAL_STREET`, `NODE_LEGAL_CITY`, `NODE_LEGAL_ZIP`, `NODE_LEGAL_COUNTRY`, `NODE_LEGAL_EMAIL` and `NODE_LEGAL_PHONE`.
  - `country` is `allOf` over the shared `CountryCode` schema (ISO-3166 alpha-2).
  - `email` is `allOf` over the shared `Email` schema.
  - `email` falls back to the support address when `NODE_LEGAL_EMAIL` is unset.

## Relationships
- `shared/contracts/openapi.root.yaml` supplies the `CountryCode` and `Email` schemas. They are referenced through relative `$ref`s into that file's `#/components/schemas/`.
- `src/modules/site/openapi.root.yaml` is the module's root spec. According to the comment in this file, `Operator` is carried by `GET /config` as `operator`, through `ConfigSite` in that root file.
- Per the schema description, the footer, the Terms, the Legal notice and the Privacy page print `Operator`.

## Notes
- `GET /config` leaves `operator` out until the deployment sets `NODE_LEGAL_NAME`, `_STREET`, `_CITY`, `_ZIP` and `_COUNTRY`. The schema's `required` list also includes `email`, which has a fallback to the support address.
- `vatNumber` is absent below the registration threshold. `tradeRegister` and `registrationNumber` are absent when the operator has no register. `phone` is absent when none is set.
- The endpoint is defined elsewhere. This file only defines the schema.
