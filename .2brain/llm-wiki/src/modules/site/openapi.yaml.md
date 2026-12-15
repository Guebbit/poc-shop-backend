---
source: src/modules/site/openapi.yaml
source_sha256: f6ec1b82057446d0a894f2d8673efcac48853d660d4c1cc24c52f7f984e81ecc
context_sha256: fa4ba1e86b85c54670c4efb0707e922a71643d3e1705d6b04776805b1c47e237
generated_at: 2026-12-14T14:15:39.409660+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/site/openapi.yaml

## Purpose
OpenAPI 3.1.0 module contract (version `0.1.0`) for the `site` module. It declares no routes (`paths: {}`). It owns a single schema, `Operator`, which describes who runs the site. A visitor is entitled to this provider identity before any sale or signup (e-Commerce Directive Art. 5(1), GDPR Art. 13(1)(a)).

## Key elements
- **`Operator`** is an object with `additionalProperties: false`.
  - Required: `legalName`, `street`, `city`, `zip`, `country`, `email`.
  - Optional: `vatNumber`, `tradeRegister`, `registrationNumber`, `phone`.
  - Every field maps to a `NODE_LEGAL_*` environment variable, named in its description. `email` falls back to the support address when `NODE_LEGAL_EMAIL` is unset.
  - `country` references a shared `CountryCode` schema (ISO-3166 alpha-2).
  - `email` references a shared `Email` schema.
  - Both shared schemas are referenced through a `shared/contracts/openapi.root.yaml` path and are wrapped in `allOf` so a local description can be attached.
- Optional-field semantics, as stated in the descriptions:
  - `vatNumber` is absent below the registration threshold.
  - `tradeRegister` is absent when the operator is in no register.
  - `registrationNumber` is absent when there is no register.
  - `phone` is absent when none is set.

## Relationships
- `src/modules/site/openapi.root.yaml` exposes `Operator` through `ConfigSite`. `GET /config` carries it as `operator`.
- The footer, Terms, Legal notice and Privacy page print the operator data (per the schema description).

## Notes
- `GET /config` leaves `operator` out until the deployment sets `NODE_LEGAL_NAME`, `_STREET`, `_CITY`, `_ZIP` and `_COUNTRY`. Consumers must treat `operator` as optional at the config level, even though the schema's required fields are fixed.
- The values are set once per deployment through environment variables. They are not editable at runtime through this contract.
