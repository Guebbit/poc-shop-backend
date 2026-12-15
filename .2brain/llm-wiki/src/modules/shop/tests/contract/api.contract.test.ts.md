---
source: src/modules/shop/tests/contract/api.contract.test.ts
source_sha256: f62a26998464cef20a471d86ae4d39c28bfcb26b284eeff461bf71429875ee1a
context_sha256: f37716f668f0d6aae2de945f8ec88f8cf94f0bfd324115bda67bbad01f4efc94
generated_at: 2026-12-14T14:14:52.907092+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the public `GET /shop` endpoint. They pin down the response shape: currency, ship-to countries, return address and time zone. They also check that the response leaves out the operator's identity and the Terms version, which belong to `GET /config`.

## Key elements
- **`describe('GET /shop')`** holds four tests:
  - **Default response (no credential):** expects status 200 and an exact body: `currency: 'EUR'`, `minorUnits: 2`, `shipToCountries: ['IT']`, a `returnAddress` (Guebbit Demo Shop Srl, Via Roma 1, Milano, 20100, IT), `returnPostagePayer: 'consumer'`, `backorderPromiseDays: 30` and `timeZone: 'Europe/Rome'`.
  - **Configured values:** with `NODE_DEFAULT_CURRENCY=JPY`, `NODE_SHIP_TO_COUNTRIES='it,fr'` and `NODE_RETURN_POSTAGE_PAYER=shop`, the body matches `currency: 'JPY'`, `minorUnits: 0`, `shipToCountries: ['IT', 'FR']` and `returnPostagePayer: 'shop'`. The input is lowercase and the output is uppercase.
  - **No identity or Terms version:** the body has neither `legalName` nor `termsVersion`.
  - **Time zone:** with `NODE_SHOP_TIMEZONE=Asia/Tokyo`, the body reports `timeZone: 'Asia/Tokyo'`.

## Relationships
- `@tests/contract` is imported only for its side effects, so it presumably sets up the contract-test environment. That is probably `tests/support/contract.ts`.
- `api()` from `@tests/http` (`tests/support/http.ts`) issues the `GET /shop` requests.
- `withEnvironmentOverrides` from `@tests/environment` (`tests/support/environment.ts`) temporarily sets env vars around a test body.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.

## Notes
- The default-response test depends on `tests/support/setup-environment.ts`, which sets the operator. The operator's address is the return-address fallback.
- JPY gives `minorUnits: 0` because it has no minor unit, so price inputs take whole yen.
- The first test uses `toEqual`, so any new field in the `/shop` response will break it. The other tests use `toMatchObject`.
