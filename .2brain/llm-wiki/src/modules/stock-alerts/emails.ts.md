---
source: src/modules/stock-alerts/emails.ts
source_sha256: 947edf718d99beffa753186aaf8079b6cbd64a3148855c421481f957e70b8c5a
context_sha256: 2b1876ab4789b70b025f71ece81b2efb578e2d6eb456b2b0830ae5d06368d43d
generated_at: 2026-12-15T06:31:15.795501+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/emails.ts

## Purpose
Builds the single email this module sends: the "back in stock" notification. It returns finished, translated strings, with the locale passed as an argument (the same approach as `@modules/account/emails`). The email covers one product and a link to it, with no other promotion.

## Key elements
- `BackInStockEmailInput`: the input interface.
  - `title`: the product's name in the recipient's language.
  - `productUrl`: the product's page on the paired frontend.
- `backInStockEmail(locale, name, input)`: returns an `EmailContent` object.
  - `template` is `'stock-alerts.back-in-stock'`.
  - `subject` is translated and takes the product `title`.
  - `data` holds `locale`, `pageMetaTitle`, `greeting` (uses `name`), `body` (uses `title`), `once`, `linkLabel`, `linkUrl` (set to `productUrl`) and `footer`.

## Relationships
- `@infrastructure/adapters/mailer` (`src/infrastructure/adapters/mailer.ts`): supplies the `EmailContent` type that this file returns. `tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts` is a related test in the graph.
- `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`): supplies `translator(locale)`, which resolves every string in the email.
- `src/modules/stock-alerts/service.ts` and `src/modules/stock-alerts/index.ts` are graph neighbors. This file doesn't import either of them.

## Notes
- All strings come from translation keys under `stock-alerts.email-back-in-stock.*`. The footer uses the shared key `email.footer`.
- The function builds content only. It doesn't send mail, and the template named in `template` is rendered elsewhere.
