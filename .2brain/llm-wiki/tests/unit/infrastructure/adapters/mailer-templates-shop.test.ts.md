---
source: tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts
source_sha256: 6b7f2262ff8fee0a6279595be6b023dbd1d28fc584f967528d531658b8821d13
context_sha256: 8c13b10ac29d940f3b81a303c1c8ded6043e9531af59765cb83262f4f9377042
generated_at: 2026-12-15T06:43:00.564068+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts

## Purpose
This is the shop's half of the email/PDF template guard. It checks that every template filled by the `orders`, `payments`, `delivery`, `stock-alerts`, `returns`, `shop-tasks`, `tasks` and `notifications` builders renders in every supported locale with no unresolved i18n key. The invoice document gets the same check. A missing translation key is silent, because i18next returns the key as a valid string. Rendering each template against each dictionary is the only way to catch this before an email is delivered. The core's half, covering all other modules, is `mailer-templates.test.ts`.

## Key elements
- **`registerTemplateDirectories(enabledModuleDirectories('templates'))`**: registers the real template collection, the same one `app.ts` builds at boot.
- **`contentFor(locale)`**: maps each template name (e.g. `orders.order-confirm`, `payments.refund-issued`, `delivery.shipment-lost`, `tasks.contact`) to an `EmailContent`. Each is produced by the module's own builder with fully populated sample data.
- **`minimalContentFor(locale)`**: the same idea, but with every optional input left out. It only has entries for builders that have optional inputs (purchase-hold-placed, order-canceled, the shipment/hold/fulfillment delivery emails, returns notice).
- **`throughTheQueue(data)`**: round-trips the data through `JSON.parse(JSON.stringify(...))`. This imitates the mail queue, which drops keys set to `undefined`.
- **`render(name, locale, content?)`**: renders the template with `ejs.renderFile(templateFile(name), ...)` and `root: process.cwd()`. It does not use nodemailer, so no SMTP transport is involved.
- **Test suite `email templates render in every supported locale`**:
  - Checks that `contentFor('en')` keys match `templatesOf('shop')`, so a new template can't ship without coverage.
  - Checks that each builder's `template` field equals the key it is registered under.
  - `it.each` over every locale × template asserts the HTML contains `<html lang="<locale>"` and that no dotted-identifier regex match (a raw i18next key) survives in text nodes.
  - The file continues past this point with a minimal-payload test and presumably more cases. The visible content doesn't show them.

## Relationships
- **`@infrastructure/adapters/mailer`**: supplies `registerTemplateDirectories`, `templateFile` and the `EmailContent` type.
- **`src/modules.ts`**: `enabledModuleDirectories('templates')` supplies the template directories.
- **`@infrastructure/i18n`**: `listSupportedLocales()` drives the locale matrix.
- **`@tests/mailer-templates`**: `templatesOf('shop')` gives the expected set of template names.
- **Module email builders**:
  - `orders/emails`, `payments/emails`, `delivery/emails`, `shop-tasks/emails`, `notifications/emails`, `tasks/emails`.
  - `returns` (via its index) and `stock-alerts` (via its index).
  - `invoicing/emails` (`buildDocumentView`) is imported for the invoice document check.

## Notes
- Templates are rendered from queue-roundtripped data, not the builder's own object, so `undefined` keys vanish as they do in production.
- `root: process.cwd()` matches `sendTemplatedEmail`, because templates include layouts by root-relative path (`/shared/templates/layouts/...`).
- The `template`-name test exists because `enqueueEmail` never rejects, so a mismatch would fail silently in the worker. `render()` resolves by map key and would not notice it.
- The unresolved-key regex looks for dotted identifiers with at least three segments and no spaces, between tags.
