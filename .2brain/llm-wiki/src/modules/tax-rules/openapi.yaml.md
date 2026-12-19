---
source: src/modules/tax-rules/openapi.yaml
source_sha256: c2c17c8e82b684a76f0de0a12e518bfb669453172ddc4cf3988eebc0c9d6ddb5
context_sha256: 6624a115034cf888007d9ae8526a7a5157a1fe684ba681aba3920a62bc059a9f
generated_at: 2026-12-19T12:18:57.863784+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (v1.0.0) for the `tax-rules` module. It describes an admin-facing API, tagged `TaxRule` and in the `Shop` family, for managing dated, add-only VAT data: rates, exemption reasons and country settings.

## Key elements
- **Paths**: each has a list operation (HTTP `get`) and a create operation (HTTP `post`).
  - `/tax-rules/rates`: `listTaxRates` and `createTaxRate`.
  - `/tax-rules/exemption-reasons`: `listExemptionReasons` and `createExemptionReason`.
  - `/tax-rules/country-settings`: `listCountrySettings` and `createCountrySetting`.
- **Security**:
  - Lists accept `bearerAuth` or `apiKeyAuth` with scope `read:TaxRule`.
  - Creates accept only `bearerAuth` with scope `create:TaxRule`.
- **List behavior**:
  - Lists are paginated with `PageParam` and `PageSizeParam`.
  - They return entries newest first. There is no `sort` parameter.
  - They are marked `x-cache: private-no-cache`.
  - They return 200, 401, 403 or 422.
- **Create behavior**:
  - Creates return 201 with the new entry and a `Location` header.
  - They also return 401, 403 or 422.
- **Schemas**:
  - `RatedTaxClass`: `standard`, `reduced`, `second_reduced`, `super_reduced`.
  - `VatCategory`: `S`, `Z`, `E`.
  - `ValidFrom`: a `date` string.
  - `TaxRate`: has `id`, `taxClass`, `rate`, `validFrom`, `createdAt` and `createdBy`.
  - `CreateTaxRateRequest`: has `taxClass`, `rate` and `validFrom`.
  - `TaxRatesResponse`: has `items` and `meta`.
  - Similar response and create-request schemas exist for exemption reasons and country settings: `ExemptionReasonsResponse`, `ExemptionReason`, `CreateExemptionReasonRequest`, `CountrySettingsResponse`, `CountrySetting` and `CreateCountrySettingRequest`. Only part of the exemption-reason schema was visible, and none of the country-setting schemas were.

## Relationships
- `shared/contracts/openapi.root.yaml`: this file `$ref`s it for the `PageParam` and `PageSizeParam` parameters. It also uses the `Unauthorized`, `Forbidden` and `ValidationError` responses, the `Location` header, and the `PaginationMeta` and `Id` schemas.
- `rules.yaml` and `defaults.countries.yaml` (same module): neither is referenced in the visible portion of this file.

## Notes
- **Add-only log**: entries are never edited or deleted. To correct one, add a new entry for the same key and `validFrom`; the newest wins.
- **Entry in force on a day**: the newest entry whose `validFrom` is on or before that day. For rates this is per class, and for exemption reasons it is per `key`.
- **`validFrom` limits**: it is a `YYYY-MM-DD` date on the shop's calendar (`Shop.timeZone`). It may not be before today.
- **Rate format**: `rate` is a decimal with `minimum: 0` and `exclusiveMaximum: 1`, so `0.22` means 22 %.
- **Class list**: `zero` is deliberately absent from `RatedTaxClass` because it is always 0 and has no entries. A comment says a unit test keeps the enum equal to the class list in a separate shared rules file.
- **`createdBy`**: a user id, or `system` for the starting values.
- **Strict schemas**: the visible object schemas set `additionalProperties: false`.
