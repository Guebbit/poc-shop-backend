---
source: src/modules/orders/tests/unit/emails.test.ts
source_sha256: 0a4c34e1d0c541ce14ed69f420579a16b37b2d16b2098ad14eaeeaf78188e359
context_sha256: c26db2eff9e2f583e2dacb4faace0db47e65ae499858410444c306a39b01bce4
generated_at: 2026-12-14T13:35:03.783600+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/unit/emails.test.ts

## Purpose
Unit tests for the order emails builders in `@modules/orders/emails`, centered on the order confirmation email. This email renders money and per-item lines, so the tests check that formatting, totals, localization, and legal copy are right. It also checks that the builder uses `orderTotal` instead of recomputing the total. The invoice document is tested separately, in `invoicing`'s own `emails.test.ts`.

## Key elements
- **Imports under test:** `orderConfirmEmail`, `holdExpiredEmail`, `orderCanceledEmail` and the `OrderLines` type from `@modules/orders/emails`. The visible part of the file only exercises `orderConfirmEmail`.
- **Fixtures:** `NAME` (`'Ada Lovelace'`), `ORDER_ID` (`'order-1'`), and `ORDER`. `ORDER` has two lines with distinct titles, quantities and prices, plus a shipping cost of `4.25` and currency `EUR`. The distinct values mean no field can stand in for another.
- **`describe('orderConfirmEmail')` cases:**
  - The template name is `orders.order-confirm`.
  - There is one line per item. An empty order gives `lines` of `[]`.
  - Each line carries its own title, quantity and price, such as `€100.00`.
  - Delivery promises appear only on lines that are not ready now:
    - Preorders show "ships from <date>".
    - Backordered lines with a dated promise show "N to arrive by <date>".
    - Backordered lines without a dated promise show "N to arrive within 30 days".
  - Dates print on the shop's calendar day. A `releaseDate` of `23:00Z` on 19 December is shown as December 20, 2026.
  - The total equals `orderTotal(ORDER)` (`226.75`), shipping included, and is formatted per locale (Italian gives `226,75\u00A0€`).
  - The total includes shipping.
  - The greeting contains the name and has no unresolved `{{`.
  - The locale is passed through, and the Italian subject differs from the English one.
  - Every copy slot (subject, `pageMetaTitle`, `body`, `footer`, `linkLabel`) is non-empty and is not a raw `orders.` key.
  - The shipping line is `Shipping: €4.25` when a shipping cost is set, and empty otherwise.
  - `taxNote` is `Prices include VAT.` only when a line has a non-zero `taxRate`.
  - The trader, legal guarantee and complaints contact appear in the recipient's language. This case runs under `withEnvironmentOverrides` with `NODE_LEGAL_NAME` and `NODE_LEGAL_EMAIL`, and it checks English and Italian guarantee text.
  - `linkUrl` equals `orderFrontendLink({ locale, id })`.
  - A line title that looks like a translation key (`orders.email-confirm.greeting`) is not re-resolved through `t()`. This is the "Phase 6 regression" case.

## Relationships
- **`src/modules/orders/emails.ts`**: the module under test, which supplies the builders and the `OrderLines` type.
- **`src/modules/orders/domain/index.ts`** and **`src/modules/orders/domain/totals.ts`**: `orderTotal` is imported from the domain index. The tests assert that the email's `total` agrees with it. The file's header comment says the sum itself is covered elsewhere.
- **`src/modules/orders/config.ts`**: `orderFrontendLink` builds the expected `linkUrl`. A comment says that function has its own unit suite.
- **`tests/support/environment.ts`**: `withEnvironmentOverrides` is imported as `@tests/environment` and sets the legal-name and legal-email env vars for the trader/contact test.

## Notes
- The test names `it('puts each item"s own …')` and `'recipient"s'` use a straight `"` where an apostrophe would normally go.
- The date test's comment assumes a Rome-based shop timezone (UTC+1). The tests don't show where that timezone is configured.
- The legal-copy test wraps its assertions in `Promise.resolve().then(...)` inside `withEnvironmentOverrides`, and the test returns the resulting promise.
