---
source: src/modules/tax-rules/routes.ts
source_sha256: 53fa2804e5b19fe80cddd5896774187bd0a20a0b9b0093f9c7f513b3fab6c126
context_sha256: dfc11233cd8202877a66a499e86c9434e4b1ad4402ca35abfb3e016d23b2ca19
generated_at: 2026-12-19T12:19:21.957746+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/routes.ts

## Purpose
Defines the Express route table for the tax-rules module. Nothing here is public: a single `router.use(getAuth, isAuthOrCredential)` gate sits above every route. Each route also declares the one permission its action needs. The module covers three kinds of resource (rates, exemption reasons, country settings). Each has a list and an add, with no read-by-id, update or delete.

## Key elements
- `router` — exported Express `Router` for the tax-rules endpoints (documented as admin only).
- `router.use(getAuth, isAuthOrCredential)` — positional auth gate. It guards every route below it, and nothing is above it.
- `GET /rates` — requires `read` on `TaxRule`, applies `privateNoCache`, handled by `getTaxRates`.
- `POST /rates` — requires `create` on `TaxRule`, handled by `postTaxRate`.
- `GET /exemption-reasons` — requires `read` on `TaxRule`, applies `privateNoCache`, handled by `getExemptionReasons`.
- `POST /exemption-reasons` — requires `create` on `TaxRule`, handled by `postExemptionReason`.
- `GET /country-settings` — requires `read` on `TaxRule`, applies `privateNoCache`, handled by `getCountrySettings`.
- `POST /country-settings` — requires `create` on `TaxRule`, handled by `postCountrySetting`.

## Relationships
- `@kernel/middlewares/authorizations` (`src/kernel/middlewares/authorizations.ts`) supplies `getAuth`, `isAuthOrCredential` and `requirePermission`. These handle authentication and per-route permission checks.
- `@infrastructure/http/middlewares/cache` (`src/infrastructure/http/middlewares/cache.ts`) supplies `privateNoCache`, which is applied to the three GET routes.
- `controllers/get-*.ts` and `controllers/post-*.ts` are the six handlers, one per route: `getTaxRates`, `postTaxRate`, `getExemptionReasons`, `postExemptionReason`, `getCountrySettings` and `postCountrySetting`.
- `src/modules/tax-rules/module.ts` is a graph neighbor. The file does not show how it uses the router, only that this file exports `router`.

## Notes
- Whether a route is protected depends on where it is written. Any route added above the `router.use(...)` line would skip authentication.
- `privateNoCache` means the browser may keep its own copy and revalidates it every time. The response is never cached in Redis, because it is one admin's view and not a shared answer.
- POST routes do not use `privateNoCache`. Only the GET routes do.
- Docs referenced in the file header: `docs/understand/request-flow.md#what-each-layer-does` and `docs/modules/tax-rules.md#the-pipeline`.
