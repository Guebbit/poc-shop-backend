---
source: src/modules/shop-tasks/emails.ts
source_sha256: 23445e3d6d60d92bb26efdd9826e7f16624c27fe0d02c9f784037fa10268c17c
context_sha256: 57fe03f970d62c7053ae60361148e227011de62c3ab4040665d3d8e1e3238f22
generated_at: 2026-12-14T14:09:00.950328+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/emails.ts

## Purpose
Builds the staff digest email for the shop-tasks module: one line per summary that appeared or grew, each with a link to the page listing it, rendered in the recipient's language. It carries counts and links only, with no names or addresses. Further details are in `docs/modules/shop-tasks-todos.md#the-staff-digest`.

## Key elements
- `DigestItem` — interface with `code` (a `SummaryCode`) and `count` (how many that summary counts).
- `staffDigestEmail(locale, items)` — returns an `EmailContent` with:
  - template `shop-tasks.staff-digest`;
  - a translated subject;
  - `data` holding `locale`, `pageMetaTitle`, `title` and `lines`.
  - Each line has `text` (translated, with `n` set to the count) and `link` (a frontend URL).

## Relationships
- `src/infrastructure/adapters/mailer.ts` — supplies the `EmailContent` type that the function returns. The mailer template test (`tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts`) is the related coverage.
- `src/infrastructure/i18n/index.ts` — `translator(locale)` produces the `t` function for the subject, titles and line text.
- `src/infrastructure/http/frontend-link.ts` — `frontendLink(template, locale, parameters)` builds each line's link.
- `src/modules/shop-tasks/staff-routing.ts` — `summaryLinkOf(code)` gives the link `template` and `parameters` for each item. `SummaryCode` is also imported from there.
- `src/modules/shop-tasks/index.ts` and `src/modules/shop-tasks/services/digest.ts` are graph neighbors. Only the file's contents are visible, so the exact way they call `staffDigestEmail` isn't documented here.

## Notes
- The line text key is derived from the code by string replacement: `shop-tasks.staff.<n>` becomes `shop-tasks.staff-mail.digest.<n>`. Each summary code therefore needs a matching `staff-mail.digest` dictionary entry.
- `items` is documented as never empty. The function doesn't check this.
- `locale` is passed as a plain string, and the recipient's stored language is expected.
