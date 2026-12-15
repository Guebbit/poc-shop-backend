---
source: src/modules/stock-alerts/emails.ts
generated_at: 2026-12-14T14:19:07.940313+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/emails.ts

## Purpose
Builds the single email the stock-alerts module sends: "back in stock". It returns finished, already-translated strings (with the language passed as an argument, following the pattern in `@modules/account/emails`). The email covers one product and a link to it, with no other promotion.

## Key elements
- `BackInStockEmailInput`: the input interface. `title` is the product name in the recipient's language, and `productUrl` is the product's page on the paired frontend.
- `backInStockEmail(locale, name, input)`: returns an `EmailContent` object.
  - `template` is `'stock-alerts.back-in-stock'`.
  - `subject` is translated with the product `title`.
  - `data` holds `locale`, `pageMetaTitle`, `greeting` (uses `name`), `body` (uses `title`), `once`, `linkLabel`, `linkUrl` (the `productUrl`) and `footer`.

## Relationships
- `src/infrastructure/adapters/mailer.ts`: supplies the `EmailContent` type that this file returns. The `stock-alerts.back-in-stock` template is presumably rendered there, and `tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts` is listed as a neighbor, likely covering it.
- `src/infrastructure/i18n/index.ts`: supplies `translator(locale)`, which produces the `t` function for every string.
- `src/infrastructure/i18n/context.ts`: a graph neighbor of this file. This file does not use it directly.
- `src/modules/stock-alerts/service.ts` and `index.ts`: graph neighbors of this file. Nothing in this file shows how they call it.

## Notes
- The locale is an explicit parameter, not read from ambient context, so the caller must pass the buyer's language.
- All text comes from translation keys under `stock-alerts.email-back-in-stock.*`, plus the shared `email.footer`.
- `title` is expected to be already localized, since this file does not translate it.
