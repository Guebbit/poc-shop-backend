---
source: src/modules/orders/tests/unit/withdrawal-notice.test.ts
source_sha256: 40d3642508778f323d57ba336aad26bb111a973b2497347ef177fba481422f63
context_sha256: 39c8512ccfe7fa99ab3130968bd3e30a9b6d2d9e252b06ab371595f4af7993e9
generated_at: 2026-12-14T13:35:53.557376+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/unit/withdrawal-notice.test.ts

## Purpose
Unit tests for the withdrawal information and model withdrawal form included in placed-order emails (CRD Art. 6(1)(h), 8(7), Annex I). The tests check which of three cases a basket falls into (goods, digital-only, all excluded) and that every placeholder in the official text is filled: period, shop identity, goods address and postage payer.

## Key elements
- **Fixtures:** `ORDER_ID`, plus `GOODS` (a physical "Dog Bed") and `DIGITAL` (an "E-book" with `requiresShipping: false`), both in EUR.
- **`line(title, flags)`:** builds an order line. The `requiresShipping` and `noWithdrawal` flags decide which case applies.
- **`textOf(notice)`:** joins `terms`, `effects` and `form` into one string for substring checks.
- **`render(email)`:** renders the real `.ejs` template from `MODULES_ROOT/orders/templates` with `ejs.renderFile`, rooted at `REPO_ROOT`, the way the mailer does.
- **`describe('withdrawalNotice: which case applies')`:**
  - Goods: the period runs from receipt, with return instructions.
  - Digital: the period runs from the contract, with no goods-return text.
  - Mixed baskets follow the goods rules.
  - All excluded: only the Art. 6(1)(k) sentence, with empty `effects` and `form`.
  - Some excluded: the instructions stay and the excluded lines are named ("No right of withdrawal: Custom mug and Sealed soap.").
  - No exclusion text appears when nothing is excluded.
- **`describe('withdrawalNotice: every placeholder is filled')`:**
  - The shop identity appears in both `terms` and `form`.
  - The configured `NODE_WITHDRAWAL_PERIOD_DAYS` is used, while the 14 days for refund and return stay fixed.
  - The goods address is the shop address by default, or the `NODE_RETURN_ADDRESS_*` values when set.
  - The postage payer is the consumer by default, or the shop when `NODE_RETURN_POSTAGE_PAYER=shop`.
  - The notice links to the order page via `orderFrontendLink`.
  - The online withdrawal function and the Annex I(A) note 3 acknowledgement (Directive 2023/2673) appear in English and in the Italian Official Journal wording.
  - No `{{` or untranslated `orders.email-withdrawal` keys remain in `en` or `it`.
  - The Italian heading is "Diritto di recesso".
- **`describe('the placed-order email carries the notice')`:** `orderConfirmEmail(...).data.withdrawal` equals `withdrawalNotice(...)`.
- **`describe('the shared partial, rendered')`:**
  - The confirmation HTML contains the notice and the form.
  - When everything is excluded, only the exclusion sentence appears and there is no form.
  - The trader line ("Sold by …", guarantee, complaints) still prints when everything is excluded.
  - Shipping and the VAT note render in the Italian mail, per the visible test title, only when they apply.

## Relationships
- **`../../emails`:** provides the code under test: `withdrawalNotice`, `orderConfirmEmail` and the `OrderLines` type.
- **`../../config`:** `orderFrontendLink` supplies the expected order-page URL.
- **`@tests/environment`:** `withEnvironmentOverrides` temporarily sets `NODE_*` env vars (period, return address, postage payer, legal name).
- **`@tests/paths`:** `REPO_ROOT` and `MODULES_ROOT` locate the real EJS templates for the rendering tests.

## Notes
- Tests that use `withEnvironmentOverrides` return a `Promise` (often `Promise.resolve()`) from the callback. The helper is used as async, and the rendering test relies on awaiting its result.
- Some assertions check substrings of the exact legal wording, so copy changes to the notice text will break them.
- The default shop identity expected by the tests is "Guebbit Demo Shop Srl, Via Roma 1, 20100 Milano, IT".
