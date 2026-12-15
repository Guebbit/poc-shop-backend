---
source: src/modules/shop/openapi.yaml
source_sha256: b0feb22002c9b5f08edd31ce3890171b7b8a061c1d47e3cc1369ebf80cd0a1b2
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T14:14:34.041695+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (version `0.1.0`) for the `shop` module. It defines a single public endpoint, `GET /shop`, which returns the shop's commerce settings, along with the schemas that only this module's paths use.

## Key elements
- **Tag `Shop`** (`x-family: Running the shop`): groups the module's operations. It covers who the shop is, where it ships, and what it trades in.
- **`GET /shop`** (`operationId: getShop`):
  - `security: []`, so it is public.
  - `x-cache: "max-age: 60"`.
  - Returns `200` with the `Shop` schema.
  - The description says the data never changes without a redeploy.
  - Bank-transfer details are deliberately not published here. They travel on each order.
- **`Shop` schema** (`additionalProperties: false`). All fields are required:
  - `currency`: ISO-4217 code, the shop's single currency.
  - `minorUnits`: integer from 0 to 4, the number of decimal places of the currency (EUR 2, JPY 0, KWD 3).
  - `shipToCountries`: array of country codes, set by `NODE_SHIP_TO_COUNTRIES`. Checkout refuses a method that `requiresAddress` if the resolved address is outside this list.
  - `returnAddress`: a `ShopAddress`.
  - `returnPostagePayer`: a `ReturnPostagePayer`.
  - `backorderPromiseDays`: integer, minimum 1. It is the "ships within N days" promise when a backorder has no restock date. It is a legal value fixed by the server (CRD Art. 18(1)), not a setting.
  - `timeZone`: canonical IANA zone name such as `Europe/Rome`. Promised days (`releaseDate`, `restockDate`, `agreedAt`, `expectedAt`) are days on this calendar and are sent as plain days.
- **`ShopAddress`**: object with required `street`, `city`, `zip`, `country`, and optional `name`. It is the configured return address (`NODE_RETURN_ADDRESS_*`), or the operator's postal address when none is fully set.
- **`ReturnPostagePayer`**: enum `consumer | shop`. It is set by `NODE_RETURN_POSTAGE_PAYER`, and a return freezes the value it was opened under.

## Relationships
No graph neighbors; this file has no tracked interactions with other files in the dependency graph.

## Notes
- The environment variables named in the descriptions (`NODE_SHIP_TO_COUNTRIES`, `NODE_RETURN_ADDRESS_*`, `NODE_RETURN_POSTAGE_PAYER`) are the server-side sources of these values.
- Promised days are plain calendar days in `timeZone`. Clients should not convert them.
- `minorUnits` is for building price inputs. Amounts a client receives already carry their own decimal places.
