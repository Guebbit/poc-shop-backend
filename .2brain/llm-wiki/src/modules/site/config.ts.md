---
source: src/modules/site/config.ts
source_sha256: 064e641ae00fd02d399953c3c790b76ccff55a5da2fe2a074037486ff22bac2e
context_sha256: 0f7e17a72ca9f0f905cb4d3be28d6b2cf0a4e06f005f853cc47c1f0967746693
generated_at: 2026-12-14T14:15:06.946809+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/site/config.ts

## Purpose
Declares the `site` module's configuration: the operator's legal identity, expressed as `NODE_LEGAL_*` environment variables. Every field is optional, so a site runs without them, and the frontend's pages say the legal text is missing. A module that legally needs the identity requires it in its own config check (`requireOperator`).

## Key elements
- `siteConfig` — the only export. It is built with `defineConfig({ name: 'site', shape: {...} })`.
- Free-text fields (`text()`): `NODE_LEGAL_NAME`, `NODE_LEGAL_VAT_NUMBER`, `NODE_LEGAL_TRADE_REGISTER`, `NODE_LEGAL_REGISTRATION_NUMBER`, `NODE_LEGAL_STREET`, `NODE_LEGAL_CITY`, `NODE_LEGAL_ZIP`, `NODE_LEGAL_PHONE`.
- `NODE_LEGAL_COUNTRY` — uses the `country()` field type.
- `NODE_LEGAL_EMAIL` — uses the `email()` field type. It is the legal-notice address. If unset, the support address (`NODE_SUPPORT_EMAIL`) is used instead.

## Relationships
- Imports `defineConfig` from `src/infrastructure/config/define.ts` and the `country`, `email` and `text` field builders from `src/infrastructure/config/fields.ts`.
- `src/modules/site/services/operator-identity.ts` reads these variables on each call, not once at startup.
- `src/modules/site/module.ts` is a graph neighbor, which suggests it consumes `siteConfig`. The config file itself does not show how.

## Notes
- Because the values are read per call, tests can vary any of them. A deployment corrects one by restarting.
- `NODE_LEGAL_PHONE` is optional for the site. A module that sells to consumers may require it (CRD Art. 6(1)(c)).
- The `NODE_SUPPORT_EMAIL` fallback is not implemented in this file. It is only documented in a comment here.
- The module doc points to `docs/modules/site.md#operator-identity`.
