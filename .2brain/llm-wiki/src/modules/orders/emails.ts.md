---
source: src/modules/orders/emails.ts
source_sha256: 7de62424b9a2756c143e55ef34714484f0c74a05050cd60ca4b062ba08d425d4
context_sha256: b1afcbe57840c1db4b4af83f277cf7358bfcbcd06a301f4a165a5458fb392f5e
generated_at: 2026-12-14T13:20:36.615538+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/emails.ts

## Purpose
Holds the copy for every email the orders module sends, resolved into finished strings. The language is an argument and the output is final text. The queued mail template only interpolates. It follows the same rule as `@modules/account/emails`. The invoice document's own copy lives in `@modules/invoicing`, not here.

## Key elements
- **`OrderLines`** (interface): the minimum an order must provide to the builders. Each item has a quantity and a product (title, price, optional `taxRate`, `requiresShipping`, `noWithdrawal`, `releaseDate`, `preorder`). Items may also carry `backorderedQuantity`, `promisedAt` and `promiseDated`. The order has an optional `shippingCost` and a `currency`. It is structural so tests can pass small fixtures.
- **`WithdrawalNotice`** (interface): the notice as finished strings, split into `heading`, `terms`, `effectsHeading`, `effects`, `formHeading` and `form`. `effects` and `form` are empty when they do not apply.
- **`withdrawalNotice(locale, order, orderId)`** (exported): builds the right-of-withdrawal information and model form (CRD Art. 6(1)(h), 8(7), Annex I).
  - It picks a case with `withdrawalCase`: `goods` (some withdrawable line ships), `digital` (all withdrawable lines are digital) or `none` (Art. 16 excludes every line).
  - For `none` it returns only a short "none" term and empty effects and form.
  - Otherwise it fills in the period, the trader line, an online withdrawal link, the deadline, a note naming excluded lines, the effects, and the form.
  - Goods orders also get `goodsEffects`.
- **`orderConfirmEmail(locale, name, order, orderId)`** (exported): returns `EmailContent` using template `orders.order-confirm`. It is the "order received, awaiting payment" mail, not a confirmation, because the order is still `pending` when it is sent. It also carries the withdrawal notice, the trader, the legal guarantee of conformity and where to complain (CRD Art. 6(1)(c), (d), (l)). The visible code shows `data` with `locale`, `pageMetaTitle`, `greeting`, `body`, per-line strings and shipping, then continues beyond what is shown here.
- **Private helpers**:
  - `withdrawalForm`: builds the Annex I(B) form rows.
  - `goodsEffects`: covers the refund hold, where to send goods back, who pays postage and diminished value.
  - `traderLine`: builds the shop identity line.
  - `longDate`: formats dates in the recipient's locale and the shop's timezone.
  - `linePromise`: returns a delivery promise for backordered or preorder lines, or `undefined` if the line is ready now.

## Relationships
- **`@infrastructure/adapters/mailer`**: supplies the `EmailContent` type that `orderConfirmEmail` returns.
- **`@infrastructure/i18n`**: supplies `translator(locale)`, used for all copy.
- **`@domain-primitives/money`**: `formatMoney` spells amounts in the order's currency and the recipient's locale.
- **`./config`**: supplies `orderFrontendLink` for the online withdrawal link and `withdrawalPeriodDays`.
- **`./domain`**: supplies `WITHDRAWAL_REFUND_DAYS`, `WITHDRAWAL_SEND_BACK_DAYS`, `isExcludedFromWithdrawal`, `isShippedItem` and `orderTotal`. Using `orderTotal` means the email quotes the same total as the order itself, shipping included.
- **`@modules/site` and `@modules/shop`**: supply the operator identity, address and phone, return address, return postage payer, and shop timezone.
- **Other neighbors**: the orders services (`notify`, `cancel-mail`, `purchase-hold-records`), `index.ts`, and the two unit tests (`emails.test.ts`, `withdrawal-notice.test.ts`) are linked in the graph. The visible portion of this file does not show how they interact with it, apart from the tests covering it by name.

## Notes
- `product.title` is already resolved into the order's frozen locale, so the builders do not re-resolve it. The copy around it uses the recipient's locale.
- Missing frozen fields default sensibly: no `taxRate` means no VAT, and no `requiresShipping` means the line counts as shipped.
- Delivery dates use the shop's timezone, not UTC. Staff enter days on the shop's wall clock, and UTC would print the evening before.
- The confirmation email is sent immediately at order creation. Nothing in the receipt holds it back, since the receipt renders on demand. `linkUrl` points to the order page, which always has the download button.
- Shipping and "taxes included" strings are empty when the order has none.
- A `bank_transfer` order gets a separate `transferInstructionsEmail` from `payments`, not this email.
- Further documentation: `docs/modules/orders.md#cancel-and-refund-mails`.
