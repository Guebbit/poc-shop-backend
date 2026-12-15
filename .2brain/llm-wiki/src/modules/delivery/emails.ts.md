---
source: src/modules/delivery/emails.ts
source_sha256: d96785dc16f002bb23c2ae41c882d29a309052b2376a87fd28cdac754be24ed0
context_sha256: 7235bd0c90d6e0fd77af87e4477653422e589b3c87237658e22f8008e16989ab
generated_at: 2026-12-14T12:30:04.626115+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/emails.ts

## Purpose
Holds the copy for the emails the delivery module sends, resolved into finished strings. Each builder takes a locale as an argument and returns an `EmailContent` (template name, subject, and data) whose text is already translated. Whatever renders the template later resolves nothing. It follows the same rule as `@modules/account/emails`.

## Key elements
- `shipmentShippedEmail(locale, name, input)`: "on its way" email, template `delivery.shipment-shipped`. It lists the lines and adds a tracking line only when a tracking code exists. It adds a "more to follow" line when `remainingUnits > 0`. An optional `variant` (`added` or `corrected`) switches to its own subject and body keys for a mail that follows a tracking-code change.
- `shipmentDeliveredEmail(locale, name, input)`: "arrived" email, template `delivery.shipment-delivered`. When `withdrawUntil` is present (the delivery that completes the order), it adds a withdrawal deadline line. That date is formatted in UTC.
- `shipmentLostEmail(locale, name, input)`: lost or damaged parcel email, template `delivery.shipment-lost`. Subject and body are chosen by `reason`. It lists the lost lines and the units still owed. The "owed" intro is included only when there are owed lines and an `expectedAt` date. It also carries staff's message and a link to the order page.
- `holdNoticeEmail(locale, name, input)`: hold-notice email, template `delivery.hold-notice`. Subject and body are chosen by `notice` (`check_address` or `delayed`). It carries staff's optional message and the order link.
- `fulfillmentDelayedEmail(locale, name, input)`: "part of your order will be late" email, template `delivery.fulfillment-delayed`. It picks a wording variant: `passed` when `reason === 'due'`, otherwise `moved` if `expectedAt` is set, else `cleared`. The rest of this builder lies outside the visible content.
- Input types: `EmailLine`, `TrackingVariant`, `ShippedEmailInput`, `DeliveredEmailInput`, `LostEmailInput`, `HoldNoticeEmailInput`, `FulfillmentDelayedEmailInput`.
- Private helpers: `longDate` formats a date long-style in the buyer's locale on the shop's timezone. `lineTexts` renders lines as text through the `delivery.email-line` key.

## Relationships
- `src/infrastructure/adapters/mailer.ts`: supplies the `EmailContent` type that every builder returns.
- `src/infrastructure/i18n/index.ts`: supplies `translator(locale)`, used to resolve every string.
- `src/modules/shop/index.ts`: supplies `shopTimezone()`, used by `longDate`.
- `src/types/index.ts`: supplies `ShipmentLostReason` and `FulfillmentHeldParamsNotice`.
- `src/modules/delivery/services/notify.ts`, `src/modules/delivery/index.ts`, and the tests (`src/modules/delivery/tests/unit/emails.test.ts`, `src/modules/delivery/tests/unit/fulfillment.test.ts`, `tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts`) are related neighbors in the graph. The visible content does not show how they use this file.

## Notes
- Some fields are always a string, never `undefined`, because the job crosses the queue as JSON, which drops `undefined` keys. This applies to `message` (as `''`) and `owedIntro` (as `''`) in the lost email, and to `message` in the hold notice. Templates read `message` unconditionally, so a missing key would throw a ReferenceError.
- `tracking`, `more`, and `withdraw` are left `undefined` when they do not apply. The templates guard them with a `typeof ... !== "undefined"` check.
- Dates use two timezones on purpose. `longDate` uses the shop's timezone because staff enter days on the shop's wall clock. The withdrawal deadline uses UTC because it is a UTC calendar day.
- The lost email never exposes staff's internal notes. The hold notice never says why staff held the order.
