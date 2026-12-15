---
source: tests/integration/draft-language-never-leaks.test.ts
source_sha256: 37d28f3985cfe9d885a003b1029e2441e1f50005a6f274b9f710b8de59e036c3
context_sha256: 74f68d617a38412e701ada2ae107cfb7a520a219e0b29b48c1e00444d2269d0b
generated_at: 2026-12-14T15:36:36.089347+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/draft-language-never-leaks.test.ts

## Purpose
Integration test asserting that product text in a draft (inactive) language is stored and shown to the editor but never reaches a customer through the paths that outlive a product: names copied into a back-in-stock mail, an outbox event, and the product-title lookup that feeds them. Storefront reads are covered elsewhere (`src/modules/locales/tests/integration/translations.test.ts`). These cases drive the real modules, because the leak spanned two modules and a port.

## Key elements
- `productWithDraftFrench(overrides)`: fixture helper. Creates locales `en`, `it` (live) and `fr` (inactive), a product titled "Blue mug" (optionally with `onHand`), and translations `it` = "Tazza blu" and `fr` = `DRAFT_TITLE`. Returns the product id.
- `DRAFT_TITLE` (`'Tazza segreta'`): the sentinel string that must never leak.
- `jest.mock('@infrastructure/adapters/mailer')`: replaces `enqueueEmail` with `mockEnqueueEmail` so the tests can inspect how the mail queue was called.
- Test cases:
  - **Names a message outlives its product with**: `productService.titlesById` omits `fr` while it is a draft, and includes it after `localeService.activateLanguage('fr')`.
  - **Back-in-stock mail and event**: a customer whose stored `locale` is `fr` subscribes via `POST /stock-alerts`. Stock is received, `stockAlertService.sweepBuyable()` runs, and `settleOutboxNudges()` is called. The test expects one `enqueueEmail` call that does not contain the draft title and whose body contains "Blue mug". It also expects the persisted `STOCK_ALERT_SENT` outbox rows to be free of the draft title.
  - **The editor**: an admin's `GET /products/:id` still returns `translations.fr.title` as the draft title.
  - **Staff preview**: an admin request with `Accept-Language: fr` returns 200 and leaves `titlesById` output identical to what it was before.

## Relationships
- `src/kernel/registry.ts` (`registerModules`, `resolveTranslatables`) and `src/modules.ts` (`enabledModules`): `beforeEach` registers the enabled modules and resolves their translatables. These are passed to the locales service (`src/modules/locales/services/index.ts`), which `afterAll` resets to `{}`.
- `src/kernel/events.ts` (`resetDomainEvents`): called in `beforeEach` to clear domain event state.
- `src/kernel/outbox.ts` (`outboxEventModel`, `settleOutboxNudges`): used to flush the outbox and read the persisted `STOCK_ALERT_SENT` rows (event name from `src/modules/stock-alerts/events.ts`).
- `src/infrastructure/adapters/mailer.ts`: mocked so the email payload can be checked.
- `src/modules/stock-alerts/index.ts` and `src/modules/stock-alerts/service.ts` (`stockAlertService`): trigger the sweep under test.
- `src/modules/inventory/index.ts` and `src/modules/inventory/services/index.ts`: the inventory service used to receive stock for the product.
- `src/modules/products/index.ts` and `src/modules/products/services/index.ts`: the product service whose title lookup is under test. `src/modules/products/tests/factories.ts` (`createProduct`) provides the product fixture.
- `src/modules/locales/services/index.ts` (`localeService`) and `src/modules/locales/tests/factories.ts` (`givenLocale`): create locales, write translations and activate languages.
- `@tests/*` helpers: `setupTestDb`, `api`, `authenticateAs`, `authenticateAsRole`, `testCallerContext`.
- `@modules/users/model`: `userModel` is used to set the customer's `locale` directly.

## Notes
- The test sets the customer's `locale` to `fr` straight through `userModel.updateOne`. A comment in the test says profile locales are not validated against the supported list, so a buyer can hold a draft language. This is what makes the mail test meaningful.
- The `Accept-Language: fr` preview case checks that a staff preview does not change the names that later messages copy in.
- `jest.clearAllMocks()` runs after each test, so mail call counts are per-test.
