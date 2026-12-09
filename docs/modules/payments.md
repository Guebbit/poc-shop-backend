---
type: concept
audience: [developer]
---

# payments

An order's money, behind a provider port.

::: tip At a glance
**Owns** — an order's money, behind a provider port. The intent freezes a total; the confirm moves the order to `paid`.
**Depends on** — [`orders`](./orders.md) (which also publishes the `ownOrder` audit flag of a money step on the caller's own order) and [`shop`](./shop.md) (the zone of a transfer's pay-by deadline).
**Breaks if you change** — the confirm path. It is the single moment held units become a sale.
:::

## Its neighbourhood

<!-- module-graph:payments:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    payments["payments<br/><i>this module</i>"]
    cart["cart"]
    invoicing["invoicing"]
    orders["orders"]
    returns["returns"]
    shop["shop"]
    shop_tasks["shop-tasks"]
    stats["stats"]

    cart --> payments
    invoicing --> payments
    returns --> payments
    shop_tasks --> payments
    stats --> payments
    payments --> orders
    payments --> shop
    orders -. "order.canceled" .-> payments
    orders -. "order.created" .-> payments
    payments -. "payment.refunded" .-> invoicing
    payments -. "payment.refunded" .-> returns
    payments -. "payment.amount_mismatch" .-> shop_tasks
    payments -. "payment.dispute_opened" .-> shop_tasks
    payments -. "payment.dispute_updated" .-> shop_tasks
    payments -. "payment.refund_canceled" .-> shop_tasks
    payments -. "payment.refund_failed" .-> shop_tasks
    payments -. "payment.refund_owed_after_dispute" .-> shop_tasks
    payments -. "payment.refund_owed_by_hand" .-> shop_tasks
    payments -. "payment.refund_reversed" .-> shop_tasks
    payments -. "payment.refund_unrecorded" .-> shop_tasks
    payments -. "payment.refunded" .-> shop_tasks
    payments -. "payment.return_refund_short" .-> shop_tasks

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class cart,orders core;
    class invoicing,returns,shop,shop_tasks,stats supporting;
    class payments centre;
```

<!-- module-graph:payments:end -->

## Who can do what

Every rule this module declares and who holds it, role by role. The rule is what a route guard asks for; the set is what a role lists.

<!-- permissions:start -->

| Rule              | Set                | `guest` | `unverified` | `customer` | `manager` | `warehouse` | `support` | `editor` | `moderator` | `admin` | `operator` | Credential | What it lets them do                                                                                                                                                  |
| ----------------- | ------------------ | ------- | ------------ | ---------- | --------- | ----------- | --------- | -------- | ----------- | ------- | ---------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `read:Payment`    | `PaymentOwn`       | —       | ✅ own       | ✅ own     | ✅ own    | ✅ own      | ✅ own    | ✅ own   | ✅ own      | ✅ own  | —          | —          | Read the caller's own payments.                                                                                                                                       |
| `display:Payment` | `PaymentDisplay`   | —       | —            | —          | ✅        | —           | ✅        | —        | ✅          | ✅      | —          | ✅         | Read every payment in the shop — the support desk helping with an order that is never their own, and the shop manager seeing the money behind the orders they handle. |
| `create:Payment`  | `PaymentRecording` | —       | —            | —          | —         | —           | —         | —        | ✅ ⚡c      | ✅ ⚡c  | —          | —          | Record a payment that arrived outside the provider — cash, a transfer, by hand.                                                                                       |
| `create:Refund`   | `PaymentRefunding` | —       | —            | —          | —         | —           | —         | —        | ✅ ⚡c      | ✅ ⚡c  | —          | —          | Return money to the payer — refund a payment, whole or in part.                                                                                                       |

✅ held · `own` only the caller’s own rows · ⚡c / ⚡s needs a freshly proved session (critical / sensitive) ·
Credential: ✅ when an API key can be minted with the rule (a tier without an api-keys module mints none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.yaml`, asked of the
evaluator — [Authorization](../understand/authorization.md) explains the model.

<!-- permissions:end -->

## The story

A payment is _about_ an order: the intent freezes its total, the confirm moves its status to
`paid`. The arrow never comes back — [`orders`](./orders.md) announces `order.canceled` with the
`refund` it owes, and this module answers by opening the refund. The event is an outbox row written
with the cancel, so the promise survives a crash; the refund RECORD is the promise from then on.

The payment also remembers every cancel event id it handled (`handledCancelEvents`, never on the
wire), even one that had nothing to refund. A redelivery of a handled event refunds nothing, so
staff voiding that refund is final: the event cannot pay it again. An open record is finished by
the refund sweep, not by a redelivery.

This module's `order.canceled` listener also closes a card intent nobody ever finished, so an
abandoned one cannot resolve at the provider days later with no local row left to catch the charge
it makes. Best-effort and first: a payment already `succeeded` is the refund's to give back, never
the intent close's.

**A refund that cannot be sent yet is a record, never a marker on the order.** The listener opens
the record before the provider is asked. If the database fails before that, the listener rejects
and the relay delivers the event again. After it, a provider refusal is logged and the event is
answered: the refund sweep (`retryOpenRefunds`) finishes the open record with the same idempotency
key, for as long as it takes. A hand-paid order opens its record too and waits for an operator:
it shows on the needs-attention list as `manual_refund_owed`, and `settleRefundByHand` (the
operator confirming the money went back) is what settles it. Opening that record announces
`payment.refund_owed_by_hand` in the same transaction, and [tasks](./tasks.md#system-tasks) opens a
`manual_refund_owed` task from it; a refusal that ends the retrying (`payment.refund_failed` with
`final: true`), an amount mismatch, a dispute and a dashboard refund the import could not record
(`payment.refund_unrecorded`) open theirs the same way.

**`settlePayment` is the one place where the money and the goods agree.** It moves the order to
`paid` in the same transaction, and `markPaid` commits the order's held units there rather than
announcing and hoping: that instant is the only moment a hold becomes a paid claim (the units leave
the shelf later, at shipment).

It is reached three ways — the confirm, the sync, and the provider's webhook — and there is exactly
one of it because two would drift, and drifted copies would settle one order twice. Every write inside it
is conditional on the payment still being settleable, and the two terminal statuses are deliberately
outside that set: that absence is what makes a provider retrying a delivery for three days find
nothing left to move.

::: tip The provider is a port, and the implementation is fake on purpose
Nothing above `providers/` knows which processor is wired in. The fake is what lets the whole
checkout-to-paid path run in tests and in the demo profile without a sandbox account — including
the 3-D Secure challenge and the webhook, which it imposes exactly as a real provider would.
Swapping in a real processor is one file behind an interface that already exists. It is the
anticorruption layer of [Strategic DDD](../understand/strategic-ddd.md#_2-context-map-—-how-a-module-reaches-its-siblings):
the processor's own shapes stop at `./providers`.
:::

::: warning The card never reaches this server
`POST /payments/{id}/confirm` takes an opaque method reference the browser's provider widget
produced, never a card number. That is what keeps the deployment in the light PCI DSS bracket
rather than the heavy one, and it is why the request schema refuses a value shaped like a PAN.
:::

## The answer is not always immediate {#the-answer-is-not-always-immediate}

Two statuses sit between submitted and settled, and a lifecycle without them loses every European
card payment the bank decides to challenge:

Full detail: [How a payment settles](./payments-settlement.md#the-answer-is-not-always-immediate).

## The pre-check, and the final write {#the-pre-check-and-the-final-write}

Two different questions, asked at two different moments, both owned by `orders`:

Full detail: [How a payment settles](./payments-settlement.md#the-pre-check-and-the-final-write).

## One settlement transaction {#one-settlement-transaction}

A success settles in ONE Mongo transaction with an explicit session. `markPaid` takes the session and
commits the order's hold itself (paid means stock committed, as cancelled means stock released).

Full detail: [How a payment settles](./payments-settlement.md#one-settlement-transaction).

## Lost webhooks {#lost-webhooks}

A provider's webhook is the authority on a payment, and a webhook can be lost: a deploy at the wrong
moment, a retry window that ran out, a browser closed before the sync. Two nets sit under it, and
both end in the one settlement the webhook, the confirm and the sync already share
(`settlement.ts#settleFromProvider`), so none can drift from the others.

Full detail: [How a payment settles](./payments-settlement.md#lost-webhooks).

## Status transitions {#status-transitions}

`requires_confirmation` is entered once, by `POST /payments`, and never again — nothing a
provider reports is ever that value. From there, every non-terminal status can settle to any other
non-terminal status. Three sets in `domain/lifecycle.ts` say which write may run from where:

Full detail: [How a payment settles](./payments-settlement.md#status-transitions).

## Offline payments {#offline-payments}

Not every payment goes through the provider: an admin can record money that arrived some other
way — cash at the counter, a phone order paid by bank transfer — on a still-`pending` order.

Full detail: [Offline and bank-transfer payments](./payments-offline.md#offline-payments).

## Refunds {#refunds}

Money going back to the buyer: the record, the send, and every way it can fail or be made outside the app.

Full detail: [Refunds and refund failures](./payments-refunds.md#refunds).

### Refund records {#refund-records}

See [Refunds and refund failures](./payments-refunds.md#refund-records).

### Sending a refund: the claim, the fence, the delay {#sending-a-refund-the-claim-the-fence-the-delay}

See [Refunds and refund failures](./payments-refunds.md#sending-a-refund-the-claim-the-fence-the-delay).

### When a card refund cannot go back {#when-a-card-refund-cannot-go-back}

See [Refunds and refund failures](./payments-refunds.md#when-a-card-refund-cannot-go-back).

### When the provider reports a refund's own status {#when-the-bank-sends-a-refund-back}

See [Refunds and refund failures](./payments-refunds.md#when-the-bank-sends-a-refund-back).

### Telling the buyer their refund cannot reach the card {#telling-the-buyer}

See [Refunds and refund failures](./payments-refunds.md#telling-the-buyer).

### Refunds made outside the app {#refunds-made-outside-the-app}

See [Refunds and refund failures](./payments-refunds.md#refunds-made-outside-the-app).

### Cancelling a refund {#cancelling-a-refund}

See [Refunds and refund failures](./payments-refunds.md#cancelling-a-refund).

## Disputes {#disputes}

A buyer can ask their bank to take a card payment back. The bank does it at once, and a window of
about 7 to 21 days opens for the shop to send evidence. The application shows the dispute, alerts
staff, and refuses to refund twice; the answer itself is given in the provider's own dashboard.

Full detail: [Disputes and writing an adapter](./payments-disputes-and-adapters.md#disputes).

## Bank transfer {#bank-transfer}

At checkout the customer may choose `bank_transfer` instead of `card` — `GET /payments/methods`
says whether this deployment offers it at all, which is only once `NODE_BANK_TRANSFER_BENEFICIARY`
and `_IBAN` are both set. This module owns the method outright: its settings, its reference, its
instructions and the two mails around them.

Full detail: [Offline and bank-transfer payments](./payments-offline.md#bank-transfer).

## Matching a transfer back to its order {#matching-a-transfer-back-to-its-order}

The bank never tells this app anything — there is no statement feed, no webhook, no polling.
Instead the transfer payment gives the customer a clean code to write into the transfer, and an
admin reads it back off the bank's own website:

Full detail: [Offline and bank-transfer payments](./payments-offline.md#matching-a-transfer-back-to-its-order).

## Libraries

`ibantools` is this module's alone — see [Package Dependencies](../reference/package-dependencies.md)
for where it sits among everything else this repo depends on. Used once, at boot: it is what
the `paymentsConfig` boot check runs `NODE_BANK_TRANSFER_IBAN`/`_BIC` through before the deployment is allowed to
advertise `bank_transfer` at all.

| Library                      | Maintained    | What it costs you                                                              |
| ---------------------------- | ------------- | ------------------------------------------------------------------------------ |
| `ibantools` (chosen)         | active, typed | IBAN + BIC validation and formatting for every SEPA country, zero dependencies |
| a hand-rolled mod-97 check   | —             | exactly the kind of validation `CLAUDE.md` rules out writing by hand           |
| trusting the value unchecked | —             | a mistyped IBAN in `.env` sends every customer's money to the wrong account    |

The RF reference above is ALSO a hand-rolled mod-97 check, and is not a contradiction of the row
just above: `ibantools` validates IBAN and BIC only, has no ISO 11649 support at all, and no
maintained package on npm covers this narrow a spec — the "only then write it ourselves" branch of
`CLAUDE.md`'s own dependency rule, not the one the IBAN row warns against skipping.

## The pipeline

Three entry points, one settlement. What differs between them is only how the provider was asked.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 55}}}%%
flowchart LR
    A["create intent"] --> B["total frozen<br/><i>unique on orderId — one payment per order</i>"]
    B --> C["confirm<br/><i>method reference, never a card</i>"]
    C --> D{"the provider port<br/><i>your adapter · test double in dev</i>"}
    D -.->|"requires_action<br/>processing"| S["browser finishes<br/><i>POST /:id/sync</i>"]
    W["provider webhook<br/><i>the authority</i>"] --> ST
    S --> ST["settlePayment<br/><i>the only place money is reconciled</i>"]
    D -->|"succeeded / declined"| ST
    ST -.->|declined| E["order stays pending<br/><i>units still held</i>"]
    ST -->|succeeded| F["order → paid<br/><i>orders</i>"]
    F --> G["commit the hold<br/><i>orders · no counter moves<br/>until the parcel ships</i>"]
    OC["orders"] -. "order.canceled" .-> R["refund<br/><i>if one was due</i>"]

    classDef step fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef port fill:#ede9fe,stroke:#7c3aed,color:#111827;
    classDef done fill:#ccfbf1,stroke:#0f766e,color:#111827;
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#111827;
    class A,B,C,OC,S,W step;
    class D,ST port;
    class F,G,R done;
    class E bad;
```

## The staff Payments page {#the-staff-payments-page}

Four reads behind one admin page, all `display:Payment` (support, manager, moderator, admin) and never
shared-cached. A payer reads their own payment through `GET /orders/{id}/payments` or, by its own id (the
`Location` of `POST /payments`), `GET /payments/{id}`; a stranger's is the same 404 as a missing one.

Full detail: [The staff Payments page, mails and retention](./payments-staff-and-retention.md#the-staff-payments-page).

## The two mails {#the-two-mails}

Payments sends the buyer's money mails itself, from listeners on its own events, so every path
that settles money is covered: the webhook, the browser confirm, an offline record and the
recovery sweep.

Full detail: [The staff Payments page, mails and retention](./payments-staff-and-retention.md#the-two-mails).

## The order timeline {#the-order-timeline}

Payments feeds the order's [timeline](./orders.md#the-timeline) through `orderService.appendTimeline`,
in the transaction of the fact each row describes, so a write that lost its race leaves no row.

Full detail: [The staff Payments page, mails and retention](./payments-staff-and-retention.md#the-order-timeline).

## Configuration

| Variable                                | Default  | Meaning                                                                                                                                                                                                                                                                                                                   |
| --------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_PAYMENT_PROVIDER`                 | —        | Which registered implementation answers. Unset: no card payments (`card` is not listed). A name this process does not carry throws at boot rather than silently taking no payments                                                                                                                                        |
| `NODE_PAYMENT_WEBHOOK_SECRET`           | —        | What `POST /payments/webhook/{provider}` verifies deliveries against. With a live provider this is THEIR signing secret, and it is the only thing between an attacker and marking any order paid. A comma-separated list is a ring for rotating it: the first entry signs, any entry verifies, every entry 16+ characters |
| `NODE_DEFAULT_CURRENCY`                 | see shop | Owned by [`shop`](./shop.md#configuration). Stamped on every payment document at creation.                                                                                                                                                                                                                                |
| `NODE_PAYMENT_ABANDONED_RETENTION_DAYS` | `30`     | Days an attempt that never settled may sit untouched before `npm run job reap:payments` deletes it. See Retention below.                                                                                                                                                                                                  |
| `NODE_BANK_TRANSFER_BENEFICIARY`        | —        | The account name a transfer is made out to. `bank_transfer` is offered only once this and `_IBAN` are both set                                                                                                                                                                                                            |
| `NODE_BANK_TRANSFER_IBAN`               | —        | The account IBAN. Validated with `ibantools` at boot — a malformed value refuses to boot rather than silently advertising a dead account                                                                                                                                                                                  |
| `NODE_BANK_TRANSFER_BIC`                | —        | The account's BIC/SWIFT, optional even once transfer is offered. Validated at boot when set                                                                                                                                                                                                                               |
| `NODE_BANK_TRANSFER_HOLD_HOURS`         | `168`    | How long checkout holds stock for a `bank_transfer` order — a week, not `NODE_RESERVATION_TTL_MINUTES`'s fifteen minutes                                                                                                                                                                                                  |
| `NODE_PAYMENT_REFUND_RETRY_MINUTES`     | `1`      | How long an open refund sits untouched before `sweep:payment-effects` retries it. See [One settlement transaction](#one-settlement-transaction)                                                                                                                                                                           |
| `NODE_PAYMENT_ATTENTION_MINUTES`        | `60`     | How long a refund may stay open before `GET /payments/attention` lists it. The retry window is a minute, so this is how long a person would wait. See [the staff Payments page](#the-staff-payments-page)                                                                                                                 |
| `NODE_PAYMENT_RECONCILE_MINUTES`        | `15`     | How long an unsettled payment sits untouched before `sweep:payment-effects` asks the provider what became of it. See [Lost webhooks](#lost-webhooks)                                                                                                                                                                      |

The currency is stamped rather than looked up, so changing it affects new payments and leaves
existing ones reading in the currency they were actually taken in. There is no conversion
anywhere in this module: a deployment that needs several currencies needs a price per currency
on the product, not a rate here.

One more, not an environment variable — a code constant in `providers/webhook-signature.ts`,
called out here because an operator debugging a webhook has no other reason to open the file:

| Constant            | Value | Meaning                                                                                     |
| ------------------- | ----- | ------------------------------------------------------------------------------------------- |
| `TOLERANCE_SECONDS` | 300   | How far a delivery's `t=` may drift from the server's clock before it is rejected as stale. |

## Retention {#retention}

Two questions came up here, and both have a real answer worth writing down rather than leaving
implicit in the code.

Full detail: [The staff Payments page, mails and retention](./payments-staff-and-retention.md#retention).

## Writing a payment adapter {#writing-a-payment-adapter}

The boilerplate ships no PSP adapter. Production offers bank transfer and offline payments; card
payments exist the day a deployment adds one file and one `registerPaymentProvider` call. This
section is what that file has to get right. Everything said about Stripe is a claim about a third
party and can go stale: check [Stripe's docs](https://docs.stripe.com/payments/paymentintents/lifecycle)
before relying on it, and test against the provider's sandbox on the deployment that picks it.

Full detail: [Disputes and writing an adapter](./payments-disputes-and-adapters.md#writing-a-payment-adapter).

## Alert rules {#alert-rules}

This module's own rules are in its `alerts.yaml`, with their `promtool` cases in `alerts.test.yaml`; `npm run regenerate` joins them into the app rules ([Prometheus](../operate/prometheus.md#alert-rules)). Every threshold is a starting point: tune it to your traffic before trusting it. <!-- doc-paths:ignore -->

| Alert                             | What it means                                                                                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PaymentWebhookSignatureFailures` | a payment webhook failed its signature check                                                                                                                  |
| `PaymentAmountMismatch`           | the provider reported a success for an amount, currency or payment that is not the frozen one                                                                 |
| `PaymentWebhookUnreadable`        | a signed provider message the adapter or schema could not read: [guide](../modules/payments-disputes-and-adapters.md#a-signed-message-the-app-could-not-read) |
| `PaymentWebhookFailing`           | the payment webhook route answered a 5xx in 30 min                                                                                                            |

## After restoring a backup {#after-a-restore}

The shared [Restoring](../operate/backups-restoring.md) page ends at starting the stack; this module adds one more step after it.

**Reconcile with the payment provider.** The restored database forgets every payment and refund
made after the snapshot, while the provider still holds them. The sweep and the refund sync only
reach payments the restored database still has, so compare by hand: open the provider dashboard's
payments and disputes since the snapshot and check each against the app. Each one the app lacks is
a buyer charged with no order: refund it at the provider, or re-create the order by hand. The
payment sweep (`sweep:payment-effects`) runs by itself every 5 minutes once the restore starts cron.
Run `POST /payments/{id}/refunds/sync` on each payment refunded at the provider since the
snapshot. The shop assumes it owns its provider account: money
moved there by anything else is not reconciled.

## Moved here from the shared pages

What the shop said in the shared pages that is about this module. Each part names its source page, which now carries the text every tier shares.

### From `understand/defences/a-to-z.md`

#### Every attack, A to Z

| Attack                                  | Answered in                                                                                                                       |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 3-D Secure bypass                       | [Business logic, money and payments](#the-payment-provider)                                                                       |
| Amount sign / unit tricks               | [Business logic, money and payments](../understand/defences/business-logic.md#arithmetic-and-money)                               |
| Callback replay                         | [Business logic, money and payments](#the-payment-provider)                                                                       |
| Card testing / carding                  | [Business logic, money and payments](../understand/defences/business-logic.md#abuse-of-a-legitimate-feature)                      |
| Chargeback fraud                        | [Business logic, money and payments](#the-payment-provider)                                                                       |
| Checkout race                           | [Business logic, money and payments](../understand/defences/business-logic.md#concurrency)                                        |
| Coupon / voucher reuse                  | [Business logic, money and payments](../understand/defences/business-logic.md#concurrency)                                        |
| CSV / formula injection                 | [Injection](../understand/defences/injection.md#into-a-protocol-or-a-document)                                                    |
| Currency confusion                      | [Business logic, money and payments](../understand/defences/business-logic.md#arithmetic-and-money)                               |
| Denial of inventory / wallet            | [Business logic, money and payments](../understand/defences/business-logic.md#abuse-of-a-legitimate-feature)                      |
| Feature-flag / config exposure          | [Business logic, money and payments](../understand/defences/business-logic.md#who-the-server-derives-and-who-the-client-supplies) |
| Gift-card / wallet enumeration          | [Business logic, money and payments](../understand/defences/business-logic.md#abuse-of-a-legitimate-feature)                      |
| Inconsistent validation across channels | [Business logic, money and payments](../understand/defences/business-logic.md#who-the-server-derives-and-who-the-client-supplies) |
| Insufficient anti-automation            | [Business logic, money and payments](../understand/defences/business-logic.md#abuse-of-a-legitimate-feature)                      |
| Insufficient work factor                | [Cryptography, secrets and transport](shop.md#hashing-passwords)                                                                  |
| Integer overflow / precision loss       | [Business logic, money and payments](../understand/defences/business-logic.md#arithmetic-and-money)                               |
| Inventory reservation abuse             | [Business logic, money and payments](../understand/defences/business-logic.md#abuse-of-a-legitimate-feature)                      |
| Negative or zero quantities             | [Business logic, money and payments](../understand/defences/business-logic.md#arithmetic-and-money)                               |
| Payment callback forgery                | [Business logic, money and payments](#the-payment-provider)                                                                       |
| Price manipulation                      | [Business logic, money and payments](../understand/defences/business-logic.md#arithmetic-and-money)                               |
| Race condition / double spend           | [Business logic, money and payments](../understand/defences/business-logic.md#concurrency)                                        |
| Referral / promo abuse                  | [Business logic, money and payments](../understand/defences/business-logic.md#abuse-of-a-legitimate-feature)                      |
| Refund / return abuse                   | [Business logic, money and payments](../understand/defences/business-logic.md#abuse-of-a-legitimate-feature)                      |
| Replay of one-time actions              | [Business logic, money and payments](../understand/defences/business-logic.md#order-of-operations)                                |
| Rounding and precision                  | [Business logic, money and payments](../understand/defences/business-logic.md#arithmetic-and-money)                               |
| Scalping / inventory hoarding           | [Automation and abuse](../understand/defences/automation-and-abuse.md#accounts-and-content-at-scale)                              |
| Spam via forms                          | [Automation and abuse](../understand/defences/automation-and-abuse.md#accounts-and-content-at-scale)                              |
| Spam via forms                          | [Email and notifications](../understand/defences/email.md#how-much-mail)                                                          |
| Spam via forms (honeypot)               | [Client-side](../understand/defences/client-side.md#rows-that-need-both-halves)                                                   |
| State-machine violations                | [Business logic, money and payments](../understand/defences/business-logic.md#order-of-operations)                                |
| Stored card data                        | [Business logic, money and payments](#the-payment-provider)                                                                       |
| Timing side channel                     | [Cryptography, secrets and transport](shop.md#hashing-passwords)                                                                  |
| Trusting client-side validation         | [Business logic, money and payments](../understand/defences/business-logic.md#who-the-server-derives-and-who-the-client-supplies) |
| Trusting user-supplied identifiers      | [Business logic, money and payments](../understand/defences/business-logic.md#who-the-server-derives-and-who-the-client-supplies) |
| Unit / measurement confusion            | [Business logic, money and payments](../understand/defences/business-logic.md#arithmetic-and-money)                               |
| Weak password hashing                   | [Cryptography, secrets and transport](shop.md#hashing-passwords)                                                                  |
| Webhook forgery                         | [The API surface](../understand/defences/api-surface.md#consuming-and-being-consumed)                                             |
| Webhook replay                          | [The API surface](../understand/defences/api-surface.md#consuming-and-being-consumed)                                             |
| Workflow step skipping                  | [Business logic, money and payments](../understand/defences/business-logic.md#order-of-operations)                                |

### From `understand/security.md`

**Every budget's store carries its own prefix.** `express-rate-limit` refuses to count one request
twice in the same store (`ERR_ERL_DOUBLE_COUNT`) and tells stores apart by `store.prefix`. The
Redis and failover wrappers are plain objects, so `rateLimitStore` stamps `<namespace>:` on each.
Without it, two budgets keyed alike on one request — the account-keyed attempt and decline budgets
on `POST /payments/:id/confirm` — were reported as one hit counted twice, though each counted once
in its own namespace.

**A fifth, on the one unauthenticated WRITE.** `webhookLimiter` guards `POST /payments/webhook/{provider}`.
The signature check is the actual defence, so only an unverified delivery needs a bound:
`skipSuccessfulRequests` refunds a verified one, and the budget counts refusals (a `400` or a
`404`) per address BLOCK, the key every other anonymous budget uses. A forgery costs one HMAC per
secret, two log lines and a security event; it is bounded per block, not in total, since a proxy
pool spans many blocks. The budget is `audited: false`: a forged flood would bury the audit trail
in `security.rate_limit_hit` rows, and the refusal metric (`RateLimitRefusals`) and the
signature-failure alert (`PaymentWebhookSignatureFailures`) still fire.
Default `NODE_PAYMENT_WEBHOOK_RATE_LIMIT_MAX=60` per window.

| Budget                                     | Namespace                         | Owner       | Env var                                     | Default | Window                      | Keyed by                                                                                                | Audited |
| ------------------------------------------ | --------------------------------- | ----------- | ------------------------------------------- | ------- | --------------------------- | ------------------------------------------------------------------------------------------------------- | ------- |
| Checkouts attempted                        | `checkout`                        | `cart`      | `NODE_CHECKOUT_RATE_LIMIT_MAX`              | 10      | `NODE_RATE_LIMIT_WINDOW_MS` | the authenticated account                                                                               | yes     |
| Cart merges                                | `cart-merge`                      | `cart`      | `NODE_CART_MERGE_RATE_LIMIT_MAX`            | 10      | `NODE_RATE_LIMIT_WINDOW_MS` | the authenticated account                                                                               | yes     |
| Invoice / credit-note renders              | `invoicing-render`                | `invoicing` | `NODE_INVOICING_RATE_LIMIT_MAX`             | 20      | `NODE_RATE_LIMIT_WINDOW_MS` | the authenticated account                                                                               | yes     |
| Order CSV exports                          | `orders-export`                   | `orders`    | `NODE_ORDER_EXPORT_RATE_LIMIT_MAX`          | 10      | `NODE_RATE_LIMIT_WINDOW_MS` | the authenticated account                                                                               | yes     |
| Order staff notes                          | `orders-note`                     | `orders`    | `NODE_ORDER_NOTE_RATE_LIMIT_MAX`            | 30      | `NODE_RATE_LIMIT_WINDOW_MS` | the authenticated account                                                                               | yes     |
| Payment webhook deliveries                 | `payment-webhook`                 | `payments`  | `NODE_PAYMENT_WEBHOOK_RATE_LIMIT_MAX`       | 60      | `NODE_RATE_LIMIT_WINDOW_MS` | address block (IPv4 /24, IPv6 /48)                                                                      | no      |
| Payment confirm attempts                   | `payments-confirm-attempts`       | `payments`  | `NODE_PAYMENT_CONFIRM_RATE_LIMIT_MAX`       | 5       | 3600000ms                   | the authenticated account                                                                               | yes     |
| Payment confirm declines                   | `payments-confirm-declines`       | `payments`  | `NODE_PAYMENT_DECLINE_RATE_LIMIT_MAX`       | 3       | 3600000ms                   | the authenticated account                                                                               | yes     |
| Payment confirm declines per address block | `payments-confirm-declines-block` | `payments`  | `NODE_PAYMENT_DECLINE_BLOCK_RATE_LIMIT_MAX` | 10      | 3600000ms                   | address block (IPv4 /24, IPv6 /48)                                                                      | yes     |
| Payment intents and syncs                  | `payments-intent-sync`            | `payments`  | `NODE_PAYMENT_INTENT_RATE_LIMIT_MAX`        | 30      | 3600000ms                   | the authenticated account                                                                               | yes     |
| Returns and withdrawals opened             | `returns-write`                   | `returns`   | `NODE_RETURNS_RATE_LIMIT_MAX`               | 20      | `NODE_RATE_LIMIT_WINDOW_MS` | the authenticated account                                                                               | yes     |
| Contact submissions — per address          | `submissions`                     | `tasks`     | `NODE_SUBMISSION_RATE_LIMIT_MAX`            | 5       | `NODE_RATE_LIMIT_WINDOW_MS` | address (IPv6 /56)                                                                                      | yes     |
| Contact submissions — per email            | `submission-identity`             | `tasks`     | `NODE_SUBMISSION_RATE_LIMIT_EMAIL_MAX`      | 5       | `NODE_RATE_LIMIT_WINDOW_MS` | the submitted email or username, normalised and pseudonymised (falls back to address block when absent) | yes     |
| Contact submissions — per address block    | `submission-block`                | `tasks`     | `NODE_SUBMISSION_RATE_LIMIT_BLOCK_MAX`      | 20      | `NODE_RATE_LIMIT_WINDOW_MS` | address block (IPv4 /24, IPv6 /48)                                                                      | yes     |

#### When the limits Redis is down

- **The limit holds per worker** rather than per deployment for the length of the outage. Login's
  challenge gate and the payment decline gate read the same fallback, so they keep working.
- **Memory:** while Redis is down the global limit keeps every address it sees in the process's
  memory, for up to two windows (the `MemoryStore` moves an entry from `current` to `previous`, then
  drops it), with no cap on entries: the same as a deployment with no `limits` Redis at all.
- **The breaker** (`store-breaker.ts`) is one per process. Without it an outage adds the 1 s connect
  timeout to every request on every budget. After 30 s one request probes Redis; the rest keep
  using the fallback until it answers.
- **Signal:** `rate_limit_store_fallback_total{namespace}` counts every operation served without
  Redis; an alert on it belongs to the monitoring stack. The connection logs one `error` line per
  outage (`limits-redis.ts`); each probe that finds Redis still down can add one more from the
  store's own initialisation (`rate-limit-store.ts`), so about one every 30 s while it stays down.

### From `build/demo-profile.md`

The shop it serves is not a set of rows somebody wrote. It is [built by using the application](inventory.md#how-a-scenario-is-built) — the catalogue is seeded, and then the orders, payments, shipments, refunds and audit entries are produced by driving the real endpoints at boot.

#### The control surface

`npm run demo` and `npm run e2e:live` hand `createApp` an `extension` (`scenarios/support/demo.ts`) in-process — the only two callers, so no environment variable can switch this on, and nothing under `src/` imports it. It additionally mounts seven routes of its own, plus each shop module's levers (the two payments ones below), before the 404 catch-all, and builds the first scenario before listening:

| Variable                      | Demo value                                        | Why                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_PAYMENT_WEBHOOK_SECRET` | `demo-payment-webhook-secret` (filled when blank) | Known, so a spec can sign a payment-provider delivery for `POST /payments/webhook/fake`                                                                                                                                                                                                                                               |
| `NODE_WEBHOOK_DEMO_SINK_URL`  | unset; the frontend's runner sets it              | Seeds the demo subscription at that `https://` URL (`scenarios/webhooks.ts`), and exempts its origin from the SSRF address check in a process that loads the development doubles. The suite hosts the receiver itself over TLS, so a replay has somewhere to land; the development doubles trust its certificate whenever this is set |

```mermaid
flowchart LR
    Boot["demo boot"] --> Seed["seed the catalogue<br/>onHand: 0"]
    Seed --> Flows["drive the flows over HTTP<br/>receipts, checkouts, payments,<br/>shipping, refunds, admin edits"]
    Flows --> Backdate["backdate each order<br/>and its whole trail"]
    Backdate --> Copy["copy every collection<br/>into memory"]
    Copy --> Listen["listen on NODE_PORT"]
    Restore["POST /__test/restore"] --> Empty["empty every collection"]
    Empty --> Insert["insertMany the copy"]
    Copy -. "the same copy" .-> Insert
```

### From `understand/outbox.md`

#### The problem it solves

A payment settles: the money moved, the order is `paid`, the stock is committed. Then the process
dies. Nobody ever emitted `payment.succeeded`, so webhook subscribers never hear about a payment
that went through. The in-process [event bus](../understand/events-and-logging.md#the-domain-event-bus-and-what-it-is-not)
cannot help: it has no durability, so a crash mid-dispatch loses the event.

#### Why `payment.succeeded` is written in the settlement transaction

`settlePayment` writes the payment's `succeeded`, the order's `paid`, the hold's commit and the
`payment.succeeded` row in ONE transaction. An order found lost writes `succeeded` and an open refund
record instead, and announces nothing. The row therefore exists exactly when the money is kept.

```mermaid
flowchart TD
    W["provider says succeeded"] --> T["one transaction"]
    T --> A["payment succeeded<br/>(the gate: one caller wins)"]
    A --> B{"order still payable?"}
    B -->|yes| C["order paid + hold committed<br/>+ payment.succeeded row"]
    B -->|no| D["open refund record,<br/>no announcement"]
    C --> E["after commit: nudge relay, mail"]
    D --> F["after commit: provider refund;<br/>retryOpenRefunds if it fails"]
```

| Where the settlement dies             | What happens                                                          |
| ------------------------------------- | --------------------------------------------------------------------- |
| Before the transaction commits        | Nothing changed. The provider redelivers, or the reconcile sweep asks |
| Order cancelled before the money came | Refund record committed with `succeeded`; the sweep finishes it       |

#### Writing a consumer

- **Throw (or reject) to ask for a retry.** The bus logs it and answers `false`; the relay
  reschedules. Do not swallow errors you want retried.
- **Be idempotent on `meta.eventId` where a duplicate does harm** (stock, money, webhook fan-out);
  a mail may repeat, see [rabbitmq.md](../understand/rabbitmq.md). `webhooks/services/publish.ts` is the
  reference: a unique index plus "duplicate key means already done".
  `payments` is the second example: the payment records every `order.canceled` event id it
  handled, even one with nothing to refund, and a redelivery of a known id returns before any
  write. It must be the payment that remembers, not the refund record: staff can void a refund.
- **Attempt every target, then fail.** `fanOut` uses `Promise.allSettled` so one bad subscription
  does not starve the rest, then throws so the relay retries; already-created rows are skipped.

#### Limits, on purpose

- **Order across aggregates is not promised.** Per aggregate only.
- **Order is by write time** (`createdAt`, then `_id`). Two transactions on one aggregate that
  commit out of order are ordered by when they wrote, not when they committed.
- **Same-process consumers.** The relay dispatches on the in-process bus. A consumer in another
  service needs a queue in front, as `webhooks` has — see [RabbitMQ](../understand/rabbitmq.md).
- **A refund has no marker of its own.** A cancel's refund is the `refund` flag on the
  `order.canceled` row. `payments` opens a refund record from it; a rejection before the record
  exists makes the relay deliver the row again, and once it exists the record is the durable
  intent (the refund sweep finishes it with the same idempotency key), so a provider refusal is
  logged and the row is answered. A row that fails every attempt is parked `dead` and
  `outbox_events_dead_total` pages: after about 40 minutes of backoff with the defaults the database or the code is
  broken, which is worth a page.
- **Delivery is after the response.** Every event above is published by the relay, not inside the
  request, so a listener sees it milliseconds later and a test that asserts the effect awaits
  `settleOutboxNudges()` first.
- **Three shop events skip the outbox.** `cart.lines_removed`, `wishlist.items_removed` and
  `cart.merge_refused` stay on the in-process bus. They only write inbox notes, and losing one on
  a crash is acceptable, so no outbox row is written for them.

#### A dispute ending: one event per refund {#a-dispute-ending-one-event-per-refund}

When a dispute ends, `payments` announces the dispute's own event and, in the SAME transaction, one
`payment.refund_owed_after_dispute` per refund the dispute had refused and that is owed again. The
payment is re-read inside that transaction: the delivery's snapshot predates the write, and a second
dispute still open (or a refund settled meanwhile) changes which refunds qualify.

- **One row per refund.** Each outbox row has its own id, so `shop-tasks` opens each refund's to-do
  once however often the relay redelivers, and a crash after the commit loses none.
- **A throw in the write step** (the dispute write, its timeline row or the re-read) aborts the
  transaction: the dispute stays unrecorded and no event exists, so the provider's redelivery of the
  same report records it and raises the events then.
- **Said once.** Only a dispute that just turned closed raises them. A closed dispute flipping from
  lost to won raises one more per refund staff had marked returned against it, and one more
  (`followsFlip`) per refund still refused as `disputed`, whose earlier to-do is out of date. Nothing
  else.
- **Replace, not touch.** A later event for a refund shares its to-do key with the one the earlier
  event opened. `shop-tasks` hands the tasks engine `replaceOpen` for every one that is not
  `markedReturned`: after the redelivery check, in the same transaction, an open to-do with other
  words is closed and the new one opens; one with the same words is only touched. A redelivery of
  either event is then a no-op, so it cannot close the to-do the other opened.

See [Disputes](payments-disputes-and-adapters.md#disputes).

### From `understand/layers-quick-map.md`

**Files over the threshold that are not split** are a judgement, not a list kept here: `wc -l`
answers which they are, today. `payments/services/settlement.ts` is the standing example — confirm,
sync and webhook reconciliation, the one settlement choreography every path funnels through.

#### A port does not have to be infrastructure

`payments/providers/` and `account/oauth/providers/` are the two in the tree. `payments/providers/`
declares what a payment provider must do (a registry, errors, webhook-signature checking), ships no
real one, and selects on `NODE_PAYMENT_PROVIDER` —
so a project going live writes `stripe.ts` beside it and changes an env var, while the service, the <!-- doc-paths:ignore -->
contract and the frontend hear nothing. `account/oauth/providers/` is the same shape one step
further along: `github.ts` and `google.ts` are both real; the `fake` used in dev and tests is a
[test double](../build/test-doubles.md), outside `src/`. Neither is
`infrastructure` for the reason the table above gives: a substrate that knew what a charge or an
OAuth handshake was would be holding a business rule.

Which tier a port belongs to is the same question as everything else on this page: `image-store`
survives an application with no modules, and `payments/providers` becomes meaningless without the
domain that charges the card. The pattern is already being copied in the other direction —
`infrastructure/observability/analytics/index.ts` builds its own `NODE_ANALYTICS_PROVIDER` seam from
`createProviderRegistry` in `infrastructure/runtime/provider-registry.ts`, the same name-in, implementation-out
shape `payments/providers` uses.

### From `understand/email-and-rendering.md`

| Template                              | Module                                                   | Sent when                                                                                                                                                                                                                                                    | Who gets it                                                                  |
| ------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `account.verify-request`              | [account](account.md)                                    | signup, re-send, or a requested address change                                                                                                                                                                                                               | the address being proven                                                     |
| `account.email-change-notice`         | [account](account.md)                                    | an address change is requested                                                                                                                                                                                                                               | the OLD address                                                              |
| `account.reset-request`               | [account](account.md)                                    | a password reset is requested                                                                                                                                                                                                                                | the account's address                                                        |
| `account.setup-request`               | [account](account.md)                                    | an admin created the account with no password (links Terms + privacy)                                                                                                                                                                                        | the new user                                                                 |
| `account.reset-confirm`               | [account](account.md)                                    | a reset actually changed the password                                                                                                                                                                                                                        | the account owner                                                            |
| `account.password-changed`            | [account](account.md)                                    | a signed-in password change                                                                                                                                                                                                                                  | the account owner                                                            |
| `account.two-factor-code`             | [account](account-two-factor.md)                         | a login with the email second factor, setting that factor up, or "Confirm it's you" with an emailed code                                                                                                                                                     | the account owner                                                            |
| `account.two-factor-changed`          | [account](account-two-factor.md)                         | a factor is added, replaced or removed, 2FA is turned off, or the codes replaced                                                                                                                                                                             | the account owner                                                            |
| `account.two-factor-locked`           | [account](account-two-factor.md)                         | too many wrong codes lock the 2FA checks, or stop the app and emailed codes                                                                                                                                                                                  | the account owner                                                            |
| `account.two-factor-backup-code-used` | [account](account-two-factor.md)                         | a backup code signs someone in, or confirms it is them for a guarded action, with the count left                                                                                                                                                             | the account owner                                                            |
| `account.reauth-code`                 | [account](account-sessions.md)                           | step-up for an account with no password                                                                                                                                                                                                                      | the account owner                                                            |
| `account.sign-in-method-changed`      | [account](account-oauth.md)                              | a provider is connected to, or removed from, an existing account                                                                                                                                                                                             | the account owner                                                            |
| `account.deletion-scheduled`          | [account](account.md)                                    | an account deletion is requested                                                                                                                                                                                                                             | the account owner                                                            |
| `account.restored`                    | [account](account.md)                                    | a scheduled deletion is cancelled                                                                                                                                                                                                                            | the account owner                                                            |
| `account.deleted`                     | [account](account.md)                                    | the purge job erases the account                                                                                                                                                                                                                             | the account owner                                                            |
| `account.inactivity-warning`          | [account](account.md)                                    | the inactivity reaper's first stage                                                                                                                                                                                                                          | the account owner                                                            |
| `account.export-ready`                | [account](account.md)                                    | a data export finished                                                                                                                                                                                                                                       | the account owner                                                            |
| `account.export-failed`               | [account](account.md)                                    | a data export did not finish                                                                                                                                                                                                                                 | the account owner                                                            |
| `api-keys.minted`                     | [api-keys](api-keys.md)                                  | a credential is created                                                                                                                                                                                                                                      | the minter                                                                   |
| `api-keys.revoked`                    | [api-keys](api-keys.md)                                  | credentials are revoked wholesale                                                                                                                                                                                                                            | the account owner                                                            |
| `orders.order-confirm`                | [orders](orders.md)                                      | an order is placed                                                                                                                                                                                                                                           | the customer                                                                 |
| `orders.order-hold-expired`           | [orders](orders.md)                                      | a stock hold lapsed unpaid                                                                                                                                                                                                                                   | the customer                                                                 |
| `orders.order-canceled`               | [orders](orders.md)                                      | a person (the buyer or staff) cancels an order                                                                                                                                                                                                               | the customer                                                                 |
| `payments.payment-received`           | [payments](payments.md)                                  | a payment settles                                                                                                                                                                                                                                            | the customer                                                                 |
| `payments.transfer-instructions`      | [payments](payments.md)                                  | a bank-transfer payment opens                                                                                                                                                                                                                                | the customer                                                                 |
| `payments.transfer-expired`           | [payments](payments.md)                                  | the sweep cancels a transfer order past its deadline                                                                                                                                                                                                         | the customer                                                                 |
| `payments.refund-issued`              | [payments](payments.md)                                  | a refund outside a return settles                                                                                                                                                                                                                            | the customer                                                                 |
| `payments.refund-undeliverable`       | [payments](payments.md)                                  | a refund cannot reach the card                                                                                                                                                                                                                               | the customer                                                                 |
| `delivery.shipment-shipped`           | [delivery](delivery.md)                                  | a shipment leaves, or its tracking code is added or corrected                                                                                                                                                                                                | the buyer                                                                    |
| `delivery.shipment-delivered`         | [delivery](delivery.md)                                  | a shipment is delivered                                                                                                                                                                                                                                      | the buyer                                                                    |
| `delivery.shipment-lost`              | [delivery](delivery.md)                                  | staff report a parcel lost or damaged                                                                                                                                                                                                                        | the buyer                                                                    |
| `delivery.hold-notice`                | [delivery](delivery.md)                                  | a hold gives the buyer something to do or read                                                                                                                                                                                                               | the buyer                                                                    |
| `delivery.fulfillment-delayed`        | [delivery](delivery.md)                                  | a waiting fulfillment order's date moved or will be missed                                                                                                                                                                                                   | the buyer                                                                    |
| `returns.notice`                      | [returns](returns.md)                                    | one template, nine kinds: `withdrawal-acknowledged`, `withdrawal-recorded`, `return-requested`, `return-opened`, `return-approved`, `return-declined`, `return-closed`, `return-replaced`, `return-repaired`                                                 | the customer                                                                 |
| `orders.purchase-hold-placed`         | [orders](orders.md#the-purchase-hold)                    | a checkout is paused for review                                                                                                                                                                                                                              | the held buyer                                                               |
| `stock-alerts.back-in-stock`          | [stock-alerts](stock-alerts.md)                          | a product the buyer asked about can be ordered again                                                                                                                                                                                                         | the person who asked, unless the account is locked or its address unverified |
| `notifications.staff-notice`          | [notifications](notifications.md#work-notices-for-staff) | a work notice whose route says `email: 'now'`: a to-do opened, due in three days or overdue, a purchase hold, a refund, ship or stock write whose outcome is unknown                                                                                         | staff holding the notice's sets                                              |
| `shop-tasks.staff-digest`             | [shop-tasks](shop-tasks.md)                              | the daily digest (the weekly one for the late-preorder summary), when a summary appeared or grew                                                                                                                                                             | staff whose role does that work                                              |
| `tasks.contact`                       | [tasks](tasks.md#who-is-told)                            | a contact message arrives, once more three days before a privacy request is due, and once more when it is overdue: the full message, the reference, `[#ref]` (and `[privacy]`) in the subject, a link to the item, a plain-text part, `Reply-To` the visitor | the main mailbox (`NODE_SUPPORT_EMAIL`)                                      |
| `tasks.contact-waiting`               | [tasks](tasks.md#who-is-told)                            | the same moments as `tasks.contact`, but only while the support mailbox is a help desk ([zammad](zammad.md#the-hand-over)) and a message fell back to a to-do: `[#ref]` and a link to the item, no address, name or text, no `Reply-To`                      | the main mailbox (`NODE_SUPPORT_EMAIL`)                                      |
| `tasks.erasure-notice`                | [tasks](tasks.md#who-is-told)                            | an erasure deleted contact messages: their `[#ref]`s only, never an address, name or text, so staff can delete the mailbox copies (not sent while the support mailbox is a help desk) ([the guide](../use-the-shop/support.md#mailbox-after-erasure))        | the main mailbox (`NODE_SUPPORT_EMAIL`)                                      |

### From `understand/authorization.md`

What the system adds is a record, not a refusal. The audit rows of the steps that move money out or
in — `payment.recorded_offline`, `admin.payment.refund_requested` and `admin.payment.refunded`
(which also cover a return's refund and a remainder cancel), `order.canceled`, and a return's
approval and receipt — carry `ownOrder: true` when the caller is the buyer (`ownOrderFlag` in
`@modules/orders`, filtered with `GET /audit?flag=ownOrder`). The request row is written when a refund's record opens, before the provider is
asked: a provider that refuses leaves the record to the sweep, which has no caller, so without that
row an own-order refund finished later would carry no evidence at all.

Why trust and record rather than refuse: no shop platform ships a self-refund rule (Shopify, Stripe
and Saleor leave it to the merchant, as do Solidus and WooCommerce), and a refusal for a one-person
shop blocks its owner. Two things the record does **not** do, so they are not oversold:

The most exposed step is the hand-recorded payment (`payment.recorded_offline`): a trusted operator
can record cash that never arrived and the goods ship. The control for that is **bank
reconciliation**, not the flag: the invoice and `GET /payments?method=` list what was
recorded (filter by `method`: `bank_transfer`, `cash`, `other`), to be matched against the bank statement. A refund started in the provider's own
dashboard is outside the app and invisible to it.

There is no refund cap: this app has no unreferenced refunds — every one is tied to a payment's
`providerRef` and can never exceed what is left of it, the property whose absence makes a limit
worth having ([Adyen](https://docs.adyen.com/point-of-sale/basic-tapi-integration/refund-payment/unreferenced)
offers one only for unreferenced refunds; [Stripe](https://docs.stripe.com/refunds) never refunds
above the charge, to the same method). Auditing is what NIST SP 800-53 AC-5 lists as an example of a
compensating control where separation of duties is wanted. A deployment that wants it edits
a module's `authorization-roles.yaml` (for example, take `PaymentRecording` from the moderator in `payments`).

#### Where it lives

- **`shared/authorization-keys.generated.yaml`** — every action, rule and permission set, with each rule's subject, scope, conditions and step-up
  tier, and the `implies:` map of the staff actions. The general verbs sit in the root file; a module may declare its own verbs in its `authorization.yaml`. **`shared/rules/authorization-roles.yaml`** — the presets both seeders read, assembled from the root file and each module's `authorization-roles.yaml` ([how](../understand/authorization-model.md#a-module-adds-to-the-roles)).
  **`shared/cases/authorization.cases.yaml`** — dozens of cases, most of them denials, run by both backends. All three byte-identical in the PHP twin.
- **`kernel/permissions.ts`** turns an account's audience and its two role names into the rules for
  ONE scope, expanding sets; **`kernel/ability.ts`** builds the CASL ability and answers `holds`.
- **`@modules/access`** stores the ASSIGNMENT half — tenants and memberships, never a role's own
  permissions — with the invariants as refusals: only a holder of `assign:Role` hands out a
  role, and `customer`, `unverified` and `guest` are never granted because they are computed.
  Removing a tenant's last administrator is allowed. It also answers the protection of staff
  accounts (`canChangeAccount`). Routeless — `account`, `api-keys`, `users` and the modules that
  write on a buyer's behalf are its consumers.
- **`kernel/access/query.ts`** compiles the rules into the Mongo filter every scoped read spreads,
  so a rule that grants more returns more without anybody editing a fragment.
- **`abilities` on `GET /account`** (and on the sign-in and refresh answers) publishes the packed rules; the frontend evaluates _those_, not a
  copy of them.
- Route guards take an action and a subject. `delete:User` and `create:Refund` carry `stepUp: critical`, and the
  guard demands the fresh session and audits that it did.

### From `understand/idempotency.md`

So two programs that each create the same record under one counter-made id end up with one record, not two. A random id does not collide. Stripe
and Adyen scope by account and advise random ids too; the IETF draft leaves the scope to the server. What the account scope buys: a retry that
switches to another API key of the same person still replays, instead of running the write twice.

#### Where it is mounted

The done-mark is written after the answer has gone out, so a process stopped right then would strand
the key in flight, and a client's retry would read a false "unknown". `settleIdempotencyMarks` waits
for pending marks in `shutdownInfra` (beside the PDF renders) for that reason; the MongoDB driver
cuts in-use connections on `close()`, so without it a deploy loses a mark now and then.

#### Named exceptions

`POST /payments` and `POST /payments/{id}/sync` share one per-account hourly budget instead
(`NODE_PAYMENT_INTENT_RATE_LIMIT_MAX`, 30).

#### What a failure stores

This is Stripe's v1 rule. The alternative, dropping the record on a 5xx so the same key retries
for real, is safe only when every handler is atomic. They are not: a stock receipt commits and
then a read fails with a 500, so a rerun counts the delivery twice; a partial refund refused
after the provider moved the money would pay twice. The client therefore:

- keeps its key only after a lost connection or `409 IDEMPOTENCY_IN_FLIGHT`;
- spends it on any other answer, a 5xx included, and re-reads what the call was about (the
  payment, the stock level) before offering the button again;
- scopes the key to one operation on one subject (a refund of order A never shares a key with a
  refund of order B).

### From `understand/write-methods-post.md`

#### Create → 201

- The body answered is the created resource itself ([Success Responses](../reference/responses.md)) — a checkout answers the order
  itself, an address write answers the address.
- `Location` names the new resource's URI (RFC 9110 §9.3.3) — `Location: /products/{id}`. The
  contract declares it `required` on every 201, and the shared response check
  (`tests/support/response-contract.ts`) fails a 201 without it.
- A retried create under its `Idempotency-Key` replays the `Location` with the body.
- A sub-collection create is a create too: `POST /delivery/fulfillment-orders/{id}/shipments`
  and the digital door `POST /delivery/fulfillment-orders/{id}/fulfill` answer 201 with `Location`
  naming the shipment, and `POST /payments/{id}/refunds` answers 201
  with the new `Refund` and `Location: /payments/{id}/refunds/{refundId}`. The payment's running
  totals are one `GET /payments/{id}` away.
- **A 201 means something was created** (RFC 9110 §15.3.2). An intent that only refreshes the
  order's one payment row answers **200**.
- Anything the contract does not declare is a 422 (`additionalProperties: false`), never a column.

| Create                                             | Listed by                        | One child                               |
| -------------------------------------------------- | -------------------------------- | --------------------------------------- |
| `POST /payments/{id}/refunds`                      | `GET /payments/{id}` (`refunds`) | `GET /payments/{id}/refunds/{refundId}` |
| `POST /delivery/fulfillment-orders/{id}/shipments` | `GET /orders/{id}/shipments`     | `GET /delivery/shipments/{id}`          |

### From `understand/write-methods.md`

#### Deliberate exceptions

| Route                                                                                                                    | Differs how                                                                                                     | Why                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `POST /account/signup`                                                                                                   | a refused address still gets a 201 and the same `Location: /account`, and nothing is created                    | antibot: the refusal must look like a success                                                       |
| `PUT /cart/shipping-method`, `PUT /locales/{locale}/apps/{app}/entries/{entryId}`, `PUT /account/addresses/{id}/default` | no PATCH                                                                                                        | one field, or none; a PATCH would say exactly what the PUT says                                     |
| `POST /payments`, `POST /orders/{id}/payments`                                                                           | 200 when they refresh or convert the order's one payment row                                                    | one payment per order is a database fact                                                            |
| `PUT`/`PATCH /locales/{locale}/apps/{app}/entries`                                                                       | the app is a path segment; the body is `{ entries: { <key>: text } }`, and under PATCH a `null` deletes its key | a PUT replaces exactly what the GET on the same URI lists; the map is a real merge patch (RFC 7396) |
| `PATCH /locales/translations/{entityType}/{id}`                                                                          | an empty `fields` for a locale is a 422                                                                         | a locale with no fields is not a translation; deleting one is the locale's own `null`               |

### From `understand/defences/business-logic.md`

#### Arithmetic and money

#### Order of operations

| Attack                     | How it works                                                    | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| State-machine violations   | cancel after shipped, refund twice                              | Same answer as [State-machine violations](../understand/defences/authorization.md#order-and-state) — `ORDER_EVENTS` lists every legal move with its actors, so an illegal move is an absent event rather than a missing `if`.                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Replay of one-time actions | a resent webhook or a resubmitted form, with no idempotency key | Two layers. DOMAIN idempotence: the conditional `addRefund` write on `amountRefunded` IS the guard, and both callers come through `performRefund` — `payments/services/refunds.ts#performRefund`. TRANSPORT idempotence: `Idempotency-Key` is mounted on the writes that spend money or send mail (REQUIRED on the refund, 400 without it; password reset, email change, cancel, sync and `DELETE /account` stay without it), so a client retrying a request the server already committed replays the stored response instead of acting twice — `infrastructure/http/middlewares/idempotency.ts`, and [Idempotency](../understand/idempotency.md) |

#### Abuse of a legitimate feature

| Attack                       | How it works                               | This boilerplate                                                            |
| ---------------------------- | ------------------------------------------ | --------------------------------------------------------------------------- |
| Insufficient anti-automation | signups, reviews, votes and polls scripted | See [Automation and abuse](../understand/defences/automation-and-abuse.md). |

#### The payment provider

`POST /payments/webhook/{provider}` is the one route in this module with no session behind it: its caller is a
machine with no account. That makes it the module's most exposed surface and its most carefully
built one — the three controls below are the whole reason it can be trusted.

| Attack           | How it works                                       | This boilerplate                                                                                                                                                                                                                                                                                                                        |
| ---------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chargeback fraud | goods kept, money returned, weak proof of delivery | The application shows the dispute with its deadline, alerts staff and refuses to refund a payment the bank has taken back (refund and chargeback together pay twice). Fighting it is a commercial control done in the provider's dashboard, with proof of delivery — `payments/services/disputes.ts`, [Disputes](payments.md#disputes). |

### From `understand/analytics.md`

#### Event flow

Which implementation answers is a deployment decision, not a code path — the same shape
`NODE_PAYMENT_PROVIDER` uses in `@modules/payments/providers`. A name this build does not carry
throws at the first event rather than recording nothing quietly.

### From `understand/external-services.md`

#### PORT — a registry is already there

| Concern         | Registry                           | Ships with | What a vendor adds                                                                                                                                              |
| --------------- | ---------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **E-invoicing** | `src/modules/invoicing/providers/` | `pdf`      | Rendering the buyer's PDF. Transmitting to a tax authority is a separate one-time step at issue, not built — see [Invoicing](invoicing.md#the-e-invoicing-port) |

#### Where to shop, per port

#### GAP — no seam yet

#### 3 · What you actually give up by choosing nothing

1. **Write the adapter** next to its siblings, implementing that port's interface.
2. **Add it to the port's list** — one entry in the registry in that folder's `index.ts` (payments:
   one `registerPaymentProvider` call). A new provider is a change to this repo, not a plug-in.
   An env var naming a provider the build does not have is handled per port: payments, human
   challenge, analytics and e-invoicing throw; social login treats an unconfigured one as absent.
3. **Set the env var.** The switches live in `.env-example`; that file is the list an operator
   reads, so this page does not copy the names.
4. **Leave the default alone.** A provider-free default is a feature: it is what makes the repo
   clone-and-run, and what the test suite runs against.

For the payment port, [Writing a payment adapter](payments.md#writing-a-payment-adapter) lists
what a card adapter must map, defend and not assume.

### From `understand/modules.md`

| File            | Required?                          | What it is                                                                                                                                                                                                                                                                           |
| --------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `asyncapi.yaml` | if it owns a channel               | the same, for the async contract — `observability`, `webhooks`, `notifications`; `asyncapi.internal.yaml` (`account`, `webhooks`) and `asyncapi.webhooks.yaml` (`delivery`, `notes`, `orders`, `payments`, `returns`) are the same idea for the internal and public-webhook channels |
| `providers/`    | if the domain has an outbound port | e.g. `payments`, `invoicing` — see below                                                                                                                                                                                                                                             |

### From `understand/mongodb-mongoose.md`

- **`shop`** (the default) — the access model, then every module's starting rows
  (`scenarios/module-fixtures.ts`), then a history DRIVEN through the real endpoints: orders, payments,
  shipments, refunds. See [Demo profile](../build/demo-profile.md#how-a-scenario-is-built) and
  [The flow runner](../build/flow-runner.md).
- **`blank`** — the roles, the named accounts and the locales only.

### From `understand/modules-template.md`

#### Optional capabilities, and the files that carry them

Left out on purpose, with the module that really needs each: `rawBodyPaths` (`payments`: a signed
body), `consumers` (`webhooks`: a queue), a config slice's own `check` (`account`'s session and OAuth
settings, `payments`) and `onRegistered` (`locales`, `account`).

### From `build/concurrency-testing.md`

#### Recording the hit rate

When the window is too narrow to hit over HTTP, force it instead. The cancel-vs-pay race in `payment-races.test.ts` never landed in its window in repeated runs; the bug it guards was found by reading, and is pinned deterministically in `src/modules/payments/tests/integration/service.test.ts` by running the cancel inside a wrapped `markPaid`.

### From `build/openapi-workflow.md`

#### Naming an action

| Shape                                            | Path                                                                             | operationId                  | `actions` flag                                             | Example                                                                                                               |
| ------------------------------------------------ | -------------------------------------------------------------------------------- | ---------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **An action on a thing**                         | `POST /<things>/{id}/<verb>[-<object>]`                                          | `<verb><Subject>[<Object>]`  | the path segment in camelCase, starting with the same verb | `/mark-lost`, `markShipmentLost`, `markLost`                                                                          |
| **A child's action, flagged on its parent**      | `POST /<parents>/{id}/<children>/{childId}/<verb>`                               | `<verb><Child>[<Qualifier>]` | the operationId, with the same qualifier                   | `…/refunds/{refundId}/settle`, `settleRefundByHand`, `PaymentActions.settleRefundByHand`                              |
| **A write that makes or replaces a named thing** | that thing's noun: `/payments`, `/shipments`, `/backup-codes`, `/password/reset` | the domain verb on the noun  | the domain verb, where a flag exists                       | `POST /account/2fa/backup-codes`, `regenerateBackupCodes`; `POST /account/password/reset`, `requestPasswordReset`     |
| **A create on a child collection** (AIP-133)     | `POST /<parents>/{id}/<children>`                                                | `create<Child>`              | the child noun                                             | `POST /payments/{id}/refunds`, `createRefund`, flag `refund`; `POST /tasks/{id}/notes`, `createTaskNote`, flag `note` |
| **A login step**                                 | `/login/<step>`                                                                  | `login<Step>`                | none                                                       | `/account/login/restore`, `loginRestore`                                                                              |

### From `understand/defences/crypto-and-secrets.md`

**Why sha256 and not argon2id for tokens.** A refresh token is an HS256 JWT whose UUID `jti` carries 122 random bits —
high-entropy and one-time. There is no low-entropy secret to stretch, and argon2id would add a real per-request cost
to every token check for no gain against an offline attacker who cannot guess those bits anyway. The
reasoning is written at `src/infrastructure/security/hash-token.ts` rather than left to be re-derived.

### From `build/contract-fragmentation.md`

#### The permission on an operation

```yaml
security:
    - bearerAuth: ['display:Payment']
    - apiKeyAuth: ['display:Payment']
```

### From `understand/defences/automation-and-abuse.md`

#### The ladder

Rung 3 follows the same port shape as `PaymentProvider` (`payments/providers/index.ts`): a `none`
no-op ships in the box and always passes — what every test and the demo run through — a real
vendor is a name away behind `NODE_ANTIBOT_PROVIDER`, and its public parameters (site key and so
on) are read from `antibot` on `GET /config` so the frontend knows whether to render a challenge at all.
Turnstile ships as the worked example, and so does ALTCHA, a self-hosted proof-of-work provider
(`NODE_ANTIBOT_PROVIDER=altcha`) for a deployment that wants no third party at all — see
[antibot](antibot.md#choosing-a-provider).

### From `understand/defences/index.md`

#### The families

| Family                                                                         | What lands there                            | Where this repo stands                     |
| ------------------------------------------------------------------------------ | ------------------------------------------- | ------------------------------------------ |
| [Business logic, money and payments](../understand/defences/business-logic.md) | price manipulation, races, refunds, the PSP | closed, except what needs a real processor |

### From `understand/strategic-ddd-barrel.md`

- **A step beneath a guarded door.** The work a service does once another function has checked
  scope, ownership or state (`payments`' `settlePayment`, `inventory`'s `applyTransition`).
  Publishing it is a repository export one level up: the write goes through, the checks don't. A
  judgement call, not a file name, so a person marks the step `@internal` (TSDoc's own tag, with
  the one-line reason). `tests/cross-cutting/guarded-steps-stay-unpublished.test.ts` then refuses
  any tagged step a barrel reaches (also when a service object bundles it as `{ x: ns.fn }`, as a
  forwarding wrapper `{ x: (a) => step(a) }`, or with `...ns`), and the
  `scripts/audit/reachability/SKILL.md` audit (see [AI Auditing](../build/ai-auditing.md))
  hunts the ones nobody has tagged.

### From `understand/api-standards.md`

- Enforced by audit, with test spot-checks for the known writers (`timestamps: false` is no move,
  `revision-plugin.ts`).
- Hiding fields per role is fine in a private answer. The styles in use are payments' `staffFieldsOf`
  and delivery's `staffView`.
- The FE `staleTime` is the bound, because an FE clear does not cross tabs.

### From `build/module-lifecycle.md`

#### 1 · The folder

```
src/modules/<name>/
    module.ts                      the manifest — the only file the generated registry imports
    module.yaml                    always — the `tier:` tag, summary, subdomain, siblings it may reach; see strategic-ddd.md §2
    routes.ts                      if it serves HTTP
    controllers/*.ts               ditto
    service.ts                     if it has behaviour
    services/                      instead of service.ts, once one file stops being readable
    repository.ts · model.ts       if it owns a collection
    domain/                        if it has rules worth proving without a database
    providers/                     if it owns an outbound port — see payments/
    index.ts                       always — the convenience barrel, see strategic-ddd.md §5
    locales/{en,it,es}.json        if it produces user-facing text
    audit.ts · metrics.ts          if it records actions or numbers
    events.ts · emails.ts          if it publishes events or sends mail
    openapi.yaml                   its standalone slice of the REST contract
    asyncapi.yaml                  the same, if it owns a channel
    probes.ts                      the requests a spec cannot describe
    analytics.ts                   the event names it emits
    factories.ts                   how its test/demo records are built
    tests/unit/ · tests/contract/  co-located, deleted with the module

scenarios/<name>.ts                its demo records — outside src/, see build/demo-profile.md
```

### From `understand/strategic-ddd-subdomains.md`

#### 4. Subdomain distillation — where to spend effort

- The **expensive** tactical patterns — entities, aggregates, domain repositories, invariants at
  construction — are what `core` would earn. Outside `core` they are a signal to re-check the label or
  the build-vs-buy call, not a ban: how much logic a module has picks the pattern, the label only
  predicts it (Khononov, _Learning Domain-Driven Design_, ch. 10).
- The **cheap** two this repo already uses, `Money` and a transition table, go wherever the rule lives:
  `tasks` and `notes` (`generic`) and `payments`, `delivery` and `returns` (`supporting`) all carry tables.
  No `core` module has an aggregate today.

The two axes are independent: `access` is `generic` (§4) AND `core` (this section);
`payments` is `supporting` AND `shop`. Neither implies the other.

### From `understand/request-flow-strategies.md`

#### Validation at the edge, rules inside

**A refusal about one field names it**, whatever its code: `details.field` carries the dotted path
(`shippingAddress.zip`), so a client shows the message under that input instead of in a banner.
A schema failure is `VALIDATION_ERROR`; a business rule about one field keeps its domain code
(`RETURN_DEDUCTION_INVALID` on `handlingDeduction`). Both build their item with `fieldError` from
`@infrastructure/http/response`. This is Stripe's `param`, and RFC 9457's `errors[].pointer`.

### From `build/test-doubles.md`

#### Test doubles

A double lies about a real effect — the `fake` payment provider says "paid", the mail `log` says
"sent". Those live outside `src/`, in `scenarios/support/doubles/`, which the production image does
not copy. A process booted with `NODE_ENV=development` loads them at boot.

#### What is a double, and what is not

| Setting                 | Production                | Dev, demo, jest                          |
| ----------------------- | ------------------------- | ---------------------------------------- |
| `NODE_PAYMENT_PROVIDER` | no provider — card is off | `fake`, unless the environment names one |

**A feature with no real adapter simply does not work** in production. Today there is no real
payment adapter, so production offers no card payment: `GET /payments/methods` lists no `card`,
checkout refuses it with `409 CART_PAYMENT_METHOD_NOT_AVAILABLE`. A deployment with a bank transfer configured still checks out, by transfer.

#### Why the registration is light

The development doubles and `setup.ts` both run **before** the application is built. A double that
imported the payments module there would load a module before a test's `jest.mock` is hoisted, and
before the config gate has judged the environment. So `scenarios/support/doubles/register.ts` loads
only the registries, and each double loads what it needs on its first call.

#### What the `fake` payment provider does and does not model

| Behaviour              | The fake                                                                                                                                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 3-D Secure             | `pm_card_authentication_required` answers `requires_action`, then **settles on its own** to `succeeded`. This models "the challenge was completed"; a pending or abandoned challenge is reached with `setFakeOutcome` |
| A refund               | Leaves the intent `succeeded`, as a real provider does; the refund is its own record                                                                                                                                  |
| A refund ledger        | **None.** The service refuses an over-refund with 422 `PAYMENT_REFUND_EXCEEDS_REMAINING` before the provider is called, so a ledger here would guard a path no journey can reach                                      |
| Wrong amount, refusals | `setFakeReceipt`, `setFakeOutcome`, `setFakeRefundFailure`, keyed by `fake_pi_<paymentId>`                                                                                                                            |

#### Add a double

1. Put the file in `scenarios/support/doubles/`. A double that belongs to a module goes in a folder
   named for it (`payments/`), with a `register.ts` exporting `registerDouble`. A double only a
   development process may register (not jest) goes in that folder as `<module>/development.ts`, exporting
   `registerDevelopmentDouble` (`account/`).
2. `npm run regenerate` collects them: `modules.generated.ts` for `register.ts` (called by
   `register.ts`), `development.generated.ts` for `<module>/development.ts` (called by `development-doubles.ts`).
3. Test it under `tests/unit/scenarios/`.

#### Read next

- [Payments provider port](payments-provider-port.md)
- [Email & rendering](../understand/email-and-rendering.md#which-transport-and-who-decides)
- [Demo profile](../build/demo-profile.md)

### From `build/contract-request-data.md`

#### Every write operation

"Not refused" rather than "2xx" is deliberate. Without a scenario behind each operation a legal
body may still meet a business rule (a wrong password, a mail token, a payment signature). Those
are named in `NEEDS_STATE_OR_SIGNATURE` with the reason, and skip the legal cases. The fields the
contract cannot generate honestly (an `Id` is an ObjectId to the database, a confirmation equals
its password) are `FIELD_OVERRIDES`, per operation, never applied to the field a case is about.
Both tables are checked to name only operations that exist.

### From `understand/redis-cache-workers.md`

That is fine for every shipped worker but one — sending mail, delivering a webhook and building
an export change no cached resource. The image digest worker is the exception, and it is one of the
[writes that bypass the API](../understand/redis-cache.md#writes-that-bypass-the-api) described above: the write that enqueues
its job already cleared the target's cache tag, before the digest ran, so the response that write
re-warmed still carries the pre-digest placeholder. The worker clears the same tag a second time
once its writeback actually matches a document — never passing through the `invalidateCache`
middleware, so it calls `invalidateCacheTagsLogged` itself, same as that middleware does. See
`settleWriteback` in `infrastructure/adapters/image.worker.ts`.

### From `understand/scaling.md`

#### Graceful shutdown

1. `GET /readyz` is marked draining (503) the moment the signal arrives, by `registerSignalHandlers` (`src/infrastructure/runtime/server-lifecycle.ts`) before `stop` runs. Every response now says `Connection: close`, queue consumers are cancelled, and the copy waits `NODE_SHUTDOWN_DELAY_MS` (see [Health checks](../operate/health-checks.md#shutting-down-behind-a-load-balancer)). A second signal is ignored.
2. End the SSE streams (each told when to reconnect), then close the HTTP server: no new connections, idle keep-alive sockets dropped, in-flight requests drain. Anything still open at its share of the budget is cut.
3. Stop the locale-override refresh timer, then let started PDF renders and event deliveries
   finish (each module's `settle` hook, such as `browser`'s render wait, and `settleInFlight`).
4. `stopQueue()` before `stopCache()`: a running job would otherwise reopen the cache connection. It waits for running handlers, up to their share of the budget.
5. `stopLimitsRedis()`, then `stopDatabase()` — disconnect the stores.
6. `shutdownAnalytics()` — flush PostHog if configured.
7. `shutdownTracing()` — flush remaining OTel spans to Tempo.

### From `understand/defences/api-surface.md`

#### Consuming, and being consumed

| Attack          | How it works                                             | This boilerplate                                                                                                                                                                                                                                                                                               |
| --------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Webhook forgery | no signature, no timestamp, no replay protection         | An HMAC over `<timestamp>.<raw body>` compared in constant time, with a 300-second freshness window — and the RAW bytes preserved for that path alone, because `JSON.stringify(request.body)` is not what the sender signed — `payments/providers/webhook-signature.ts`, `payments/module.ts`'s `rawBodyPaths` |
| Webhook replay  | a real event resent, with no idempotency on the receiver | No ledger: a delivery names an intent and the provider is re-read, so a replay settles what is true now, and every write of the settlement is conditional — one transaction behind the payment's own `succeeded` write. See [The payment provider](#the-payment-provider).                                     |

### From `understand/architecture.md`

#### Design rules used here

- **SOLID**: each layer should have one main reason to change.
- **DRY**: shared logic belongs to whichever **domain owns it**, exported through that module's
  barrel — never to a shared `utils/`. Two modules needing a rule is not a reason to push it
  downward; see the `infrastructure` / `kernel` line in [Modules](../understand/modules.md).
- **KISS**: keep flows boring and predictable.
- **Future proof**: prefer seams where a database or framework could be swapped later — and note
  that a seam does not have to be substrate-tier: `payments/providers/` is a port owned by the
  domain whose business it is.

### From `build/coverage-and-confidence.md`

#### 2. Why the coverage floors were deleted

- **They told nothing mutation testing does not.** The one argument for them was speed. It stopped
  being true: the run took about 12 minutes locally and 18 on CI, and the job was report-only and
  had been red since it was created.
- **They misled.** They measured only the unit and cross-cutting run, so a repository or service
  that the integration suites test well still read as low.
- **Under v8 they even fall when a test is added.** v8 counts a branch only inside a function that
  ran, so a file whose functions all go uncalled reads 0/0 = 100%. Once a test calls one of them,
  the paths that test skips appear as misses: `payments/services/settlement.ts` went from 100% to
  28.6% when one of its 16 functions got called.

## Read next

- [Disputes and writing an adapter](./payments-disputes-and-adapters.md) — a deeper page of this module
- [Offline and bank-transfer payments](./payments-offline.md) — a deeper page of this module
- [Refunds and refund failures](./payments-refunds.md) — a deeper page of this module
- [How a payment settles](./payments-settlement.md) — a deeper page of this module
- [The staff Payments page, mails and retention](./payments-staff-and-retention.md) — a deeper page of this module
- [The provider port](./payments-provider-port.md) — the interface and the fake behind it
- [`orders`](./orders.md) — what a payment is about
- [Layers](../understand/layers.md) — what a port is and where it sits
- [Security](../understand/security.md) — what is never stored here, and this module's own rate-limit budgets
