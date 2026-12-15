---
source: src/modules/shop/service.ts
source_sha256: 31d2cf22d356dd5bafaefc783f193dee94876362b7ffad3f6c26896bdfd3ac1f
context_sha256: e165116a0e4ed9501727a0b7578e02f924d44f2c3ad0cfa5fb1d619890ae1f4d
generated_at: 2026-12-14T14:14:47.150063+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/service.ts

## Purpose
Central read-side accessor for the shop's settings. It reads live from `shopConfig()` (and the operator identity from `@modules/site`) and exposes small readers that sibling modules call: VAT country, time zone, currency, return address, postage payer, shippable countries. It also builds the body of the public `GET /shop` endpoint.

## Key elements
- `shopCountry()`: the operator's country (`operatorIdentity().country`). It is the only jurisdiction VAT is charged in.
- `shopTimezone()`: the required IANA zone name (`NODE_SHOP_TIMEZONE`). Year-numbered series and report "days" follow this calendar.
- `shopDayOf(instant)`: converts a stored instant to a shop-calendar `YYYY-MM-DD` string.
- `startOfShopDay(day)`: converts a `YYYY-MM-DD` string to the shop's midnight `Date`.
- `traderPhone()`: the operator's phone (`NODE_LEGAL_PHONE`), which is required with the shop. The withdrawal form prints it.
- `returnAddress()`: returns the configured return address only when street, city, zip and country are all set. Otherwise it falls back to the operator's legal address. The optional name is included when set.
- `addressLine(address)`: formats a `ShopAddress` on one line and skips absent parts.
- `returnPostagePayer()`: `consumer` (default) or `shop`.
- `shipToCountries()`: the configured list, or `[shopCountry()]` when empty.
- `shopCurrency()`: the single ISO-4217 currency (`NODE_DEFAULT_CURRENCY`).
- `BACKORDER_PROMISE_DAYS`: the constant `30`, used when a backorder names no restock date.
- `getShop()`: assembles the public `Shop` record with currency, `minorUnits`, `shipToCountries`, `returnAddress`, `returnPostagePayer`, `backorderPromiseDays` and `timeZone`.
- `requiredValue` (private): throws `ConfigError` when a required variable is `undefined`.

## Relationships
- `@infrastructure/config/define`: supplies `ConfigError`, which `requiredValue` throws.
- `@domain-primitives/money`: `minorUnitExponent` gives `getShop()` its `minorUnits`.
- `@domain-primitives/time`: `dayInZone` and `startOfDayInZone` back `shopDayOf` and `startOfShopDay`.
- `./config` (`shopConfig`) and `@modules/site` (`operatorIdentity`): the underlying data sources.
- The cart services (`checkout`, `view`), the delivery modules (`emails`, `presenter`, and the `announce`, `ensure`, `process`, `release-date-impact` and `slip` services, plus `get-date-impact`) and the cart backorder/preorder integration tests are graph neighbors. The file's own comments name the checkout, order and email consumers. The code shown does not say which of these call which function.

## Notes
- Under `NODE_ENV=test` the boot check is skipped. In that case `shopTimezone()` and `traderPhone()` throw `ConfigError` instead of returning `undefined`. `shopCountry()` is documented the same way but does not call `requiredValue`.
- Partial return-address config is deliberately ignored in favour of the legal address.
- `shipToCountries()` defaults to the operator's country alone, so the VAT assumption in `shopCountry` holds until a deployment widens it.
- `BACKORDER_PROMISE_DAYS` is a legal value (CRD Art. 18(1), FTC 435.2), not a setting.
- `getShop()` does not publish bank details, the legal identity or the Terms version. The last two belong to `GET /config`.
- Only one currency is supported by design.
