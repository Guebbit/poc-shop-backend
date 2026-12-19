---
source: src/modules/shop/service.ts
source_sha256: 31d2cf22d356dd5bafaefc783f193dee94876362b7ffad3f6c26896bdfd3ac1f
context_sha256: 289a67f39bc247059c674c905f551610c48ca48d7eaec39ff2c9f88791a668ce
generated_at: 2026-12-19T12:12:16.391123+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/service.ts

## Purpose
Holds the shop's settings readers, which sibling modules call to get shop-wide facts such as the VAT country, time zone, currency, return address and shipping countries. Values are read live from `shopConfig()` (or from the site's `operatorIdentity()`). The file also builds the one public read of these settings, the body of `GET /shop`.

## Key elements
- `shopCountry()`: the operator's country (`operatorIdentity().country`). It is the only jurisdiction where VAT is charged.
- `shopTimezone()`: the IANA zone from `NODE_SHOP_TIMEZONE`. Year-numbered series and report "days" follow its calendar.
- `shopDayOf(instant)`: turns a stored promise date into a `YYYY-MM-DD` string in the shop zone.
- `startOfShopDay(day)`: turns a `YYYY-MM-DD` string into the shop-zone midnight `Date`.
- `traderPhone()`: the operator's phone, which the withdrawal form prints. It is required with the shop.
- `returnAddress()`: the configured return address when street, city, zip and country are all set (name is optional). Otherwise it falls back to the operator's legal address.
- `addressLine(address)`: formats a `ShopAddress` as a single comma-separated line and skips absent parts.
- `returnPostagePayer()`: `consumer` (default) or `shop`.
- `shipToCountries()`: the configured list, or `[shopCountry()]` when none is set.
- `shopCurrency()`: the one ISO-4217 currency for the deployment (`NODE_DEFAULT_CURRENCY`).
- `BACKORDER_PROMISE_DAYS`: the constant `30`. It is the default promise when a backorder names no restock date.
- `getShop()`: assembles the public `Shop` record. It holds currency, `minorUnits`, `shipToCountries`, `returnAddress`, `returnPostagePayer`, `backorderPromiseDays` and `timeZone`.

## Relationships
- `@infrastructure/config/define` (`ConfigError`): thrown by the internal `requiredValue` helper when a required variable is unset.
- `@domain-primitives/money` (`minorUnitExponent`): used by `getShop()` to compute `minorUnits`.
- `@domain-primitives/time` (`dayInZone`, `startOfDayInZone`): back `shopDayOf` and `startOfShopDay`.
- `./config` (`shopConfig`) and `@modules/site` (`operatorIdentity`): the sources of all values.
- The cart and delivery files in the graph (checkout, view, delivery services/emails/presenter, the date-impact controller) and the cart integration tests for backorder, preorder and missing tax rate appear as neighbors. Their imports are not visible here, so this page does not describe them.

## Notes
- `NODE_ENV=test` skips the boot check. `shopTimezone` and `traderPhone` therefore throw `ConfigError` at call time instead of returning `undefined`.
- `returnAddress()` treats partial return-address config as unset, so the legal address is used instead of a half-filled one.
- `returnPostagePayer` also drives the wording of the placed-order email and the withdrawal acknowledgement, because the consumer can only bear the cost if told beforehand.
- The shop is single-currency by design. `shipToCountries` defaults to the operator's country alone so that the single-country VAT assumption holds.
- `BACKORDER_PROMISE_DAYS` is a legal value, not a setting. Orders freeze it into `promisedAt`.
- `GET /shop` does not publish bank details or the legal identity. The legal identity and Terms version belong to `GET /config`.
