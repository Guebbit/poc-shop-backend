---
source: tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts
generated_at: 2026-12-14T16:16:01.240305+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts

## Purpose
Unit test that guards the shop's half of the email/PDF template collection. It renders every template filled by the `orders`, `payments`, `delivery`, `stock-alerts`, `returns`, `shop-tasks`, `tasks` and `notifications` builders in every supported locale, and checks that no unresolved i18n key leaks into the output. It also covers the invoice document. The core modules' templates are covered by the sibling `mailer-templates.test.ts`.

## Key elements
- **`registerTemplateDirectories(enabledModuleDirectories('templates'))`**: runs at import time, so the tests render against the same template collection `app.ts` builds at boot.
- **`contentFor(locale)`**: maps each template name (e.g. `orders.order-confirm`, `delivery.shipment-lost`, `tasks.contact`) to the `EmailContent` returned by the real module builder, fed sample data.
- **`minimalContentFor(locale)`**: the same idea with every optional input omitted. Only builders that have optional inputs get an entry: purchase-hold-placed, order-canceled, the delivery builders (shipped, delivered, lost, hold-notice, fulfillment-delayed) and returns notice.
- **`throughTheQueue(data)`**: round-trips the data through JSON so `undefined` keys vanish, as they do after a real mail job is queued.
- **`render(name, locale, content?)`**: renders the template with `ejs.renderFile(templateFile(name), …, { root: process.cwd() })`. It bypasses nodemailer, so no SMTP transport is involved.
- **Test suite `email templates render in every supported locale`**:
  - Asserts that `contentFor('en')` keys equal `templatesOf('shop')`, so a new template must come with coverage.
  - Asserts each builder's `template` field equals its map key.
  - Runs `it.each` over every template × `listSupportedLocales()` and expects `<html lang="…"` in the output and no dotted-identifier text left in it (regex `>[^<>]*\b[a-z]+(?:\.[\da-z-]+){2,}\b[^<>]*<`).
  - A further minimal-payload test follows. The visible part of the file is cut off there.

## Relationships
- `@infrastructure/adapters/mailer` (`src/infrastructure/adapters/mailer.ts`): supplies `registerTemplateDirectories`, `templateFile` and the `EmailContent` type.
- `src/modules.ts`: `enabledModuleDirectories('templates')` supplies the template directories.
- `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`): `listSupportedLocales()` drives the locale matrix.
- The `emails.ts` files of the orders, payments, delivery, invoicing, shop-tasks and notifications modules (`src/modules/<module>/emails.ts`), plus the `returns` and `stock-alerts` module indexes (`src/modules/returns/index.ts`, `src/modules/stock-alerts/index.ts`): provide the builders under test. `invoicing/emails` provides `buildDocumentView`, used for the invoice document.
- `@tests/mailer-templates` (`templatesOf`): lists the collected shop templates to compare against.
- `src/infrastructure/adapters/template-registry.ts` and `src/infrastructure/i18n/catalog.ts` are graph neighbors, and the file does not import them directly.

## Notes
- A missing translation is silent. i18next returns the key itself as a valid string, so the regex check is the only pre-delivery signal.
- The file imports `@modules/tasks/emails`, but `tasks` is not among the listed graph neighbors.
- `enqueueEmail` never rejects, so the builder-name check is what catches a `template`/key mismatch that would otherwise fail silently in the worker.
- `root: process.cwd()` mirrors production `sendTemplatedEmail`, because templates include layouts via root-relative paths (`/shared/templates/layouts/...`).
