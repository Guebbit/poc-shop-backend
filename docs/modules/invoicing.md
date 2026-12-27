---
type: concept
audience: [developer]
---

# invoicing

Frozen invoice, credit-note and debit-note documents, issued from payment and refund events and by staff.

::: tip At a glance
**Owns** — the `Invoice`/`CreditNote`/`DebitNote` collections and their numbering series, outright.
**Depends on** — [`browser`](./browser.md) (`renderHtmlToPdf`: the Chromium that prints a document), [`orders`](./orders.md) (the VAT breakdown, the seller's jurisdiction, an
auth-scoped order read), [`payments`](./payments.md) (`PAYMENT_REFUNDED`), [`returns`](./returns.md) (the units that came back, for a
[double credit](#credited-twice)), [`site`](./site.md#operator-identity) (the seller block) and [`shop`](./shop.md) (the numbering zone).
**Breaks if you change** — `orders`' `ORDER_STATUS_CHANGED` payload shape, or `payments`'
`PAYMENT_REFUNDED` one; both listeners below read them by name.
:::

## Its neighbourhood

<!-- module-graph:invoicing:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    invoicing["invoicing<br/><i>this module</i>"]
    browser["browser"]
    cart["cart"]
    orders["orders"]
    payments["payments"]
    returns["returns"]
    shop["shop"]
    shop_tasks["shop-tasks"]
    site["site"]
    stats["stats"]
    tax_rules["tax-rules"]

    cart --> invoicing
    shop_tasks --> invoicing
    stats --> invoicing
    invoicing --> browser
    invoicing --> orders
    invoicing --> payments
    invoicing --> returns
    invoicing --> shop
    invoicing --> site
    invoicing --> tax_rules
    orders -. "order.billing_corrected" .-> invoicing
    orders -. "order.status_changed" .-> invoicing
    payments -. "payment.refunded" .-> invoicing
    invoicing -. "invoicing.credit_note_short" .-> shop_tasks
    invoicing -. "invoicing.credited_twice" .-> shop_tasks
    invoicing -. "invoicing.digital_cross_border_near_pause" .-> shop_tasks
    invoicing -. "invoicing.einvoice_rejected" .-> shop_tasks
    invoicing -. "invoicing.invoice_reissued_adjusted" .-> shop_tasks
    invoicing -. "invoicing.line_category_blocked" .-> shop_tasks
    invoicing -. "invoicing.stamp_outside_sdi" .-> shop_tasks

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class cart,orders core;
    class payments,returns,shop,shop_tasks,stats,tax_rules supporting;
    class browser,site generic;
    class invoicing centre;
```

<!-- module-graph:invoicing:end -->

## The story

`orders` prints an order confirmation / receipt. It is not a tax invoice: it is numbered and
emailed before any payment, and it does not freeze what it says. This module is the real thing.

The model here is Stripe's invoice lifecycle (finalize once, void rather than delete) and Magento's
"invoice at capture, credit memo at refund" — an invoice is minted from a FACT (the order was paid),
never from a request, and it is immutable from the moment it exists.

::: tip Shares a URL, not a folder
`GET /orders/{id}/invoice` and `GET /orders/{id}/credit-notes` mount at `/orders`, the same prefix
`orders` itself answers at — see [`addresses`](./addresses.md) for the precedent (`/account`,
shared with `account`) and `docs/build/contract-fragmentation.md` for why fragmenting by `basePath`
still splits the two contracts correctly.
:::

Depending on `orders` — never the reverse — is what keeps the graph acyclic. `orders` already has
`payments` and `cart` depending on it the same way; this module reuses `orderTaxBreakdown`
(`orders/domain/tax.ts`) for its own VAT arithmetic rather than re-deriving EN 16931's BR-CO-17
rounding rule ([VAT rounding](#vat-rounding-and-the-net-unit-price)) by hand a second time, and reads the order once, through `orderService.getById`, for
the auth-scoped download routes. `orders` itself carries no import of, and no wiring for, this
module at all — the one thing it knows is `paidAt` (`orders/model.ts`), stamped in the same write
that moves an order to `paid`, which is the proxy `orders`' own `actions.invoice` flag and
hard-delete refusal read instead of asking this module whether the freeze actually landed.

## Issuing a document

Three domain-event listeners, `module.ts`'s whole `subscribe()`, create the documents of the ordinary
flow; no route requests an invoice into existence. The third, `order.billing_corrected`, cancels
and reissues an invoice: see [Correcting the buyer](#correcting-the-buyer). Three staff routes write too,
each behind `create:CreditNote` and a fresh sign-in: [a credit note by hand](#credit-note-by-hand),
[reversing a credit note](#reversing-a-credit-note) and [a line's VAT category](#line-category). An order with no lines gets no invoice: there is
nothing to invoice, and `issueInvoice` answers nothing for it.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 55}}}%%
flowchart LR
    O["orders: pending → paid"] -. "order.status_changed" .-> I["issueInvoice"]
    P["payments: a refund settles"] -. "payment.refunded" .-> C["issueCreditNote"]
    B["orders: staff correct the buyer"] -. "order.billing_corrected" .-> X["correctInvoice"]
    X --> ID
    X --> CD
    I --> ID[("Invoice")]
    C --> CD[("CreditNote")]
    ID -. "reversed by" .-> CD

    classDef entry fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef own fill:#ede9fe,stroke:#7c3aed,color:#111827;
    class O,P,B entry;
    class I,C,X,ID,CD own;
```

**No invoice, no note, on purpose.** Money that never paid for a sale (a late payment on a cancelled
order, an amount mismatch) has no invoice and gets no credit note: there was no supply to reverse
(VAT Directive Art. 2(1)(a) and 65, CJEU C-419/02 BUPA). The other way to miss an invoice is a dead
invoice event (the outbox parks it after its last attempt, and a refund meanwhile skips its note).
Reviving that event is complete: after the invoice, `creditSettledRefunds` asks `payments` for the
order's settled refunds (`paymentService.settledRefundPayloads`, oldest settlement first) and issues
one note each. `refundId` is unique, so a repeat issues nothing twice.

**A failing invoice step holds the same order's later events.** The outbox delivers one order's events
in order, so while `issueInvoice` keeps failing, the order's next events wait behind it, a cancellation's
`payment.refunded` among them ([Ordered per aggregate](../understand/outbox.md#what-it-guarantees)).
The wait ends when the invoice event succeeds or is parked as `dead`. With the retry policy of
`shared/rules/outbox.yaml` (5 seconds, doubling, ten attempts) the nine waits add up to
5 + 10 + 20 + 40 + 80 + 160 + 320 + 640 + 1280 = 2555 seconds, about 43 minutes, unless
`NODE_OUTBOX_MAX_ATTEMPTS` is changed.

`issueInvoice` (`services/issue-invoice.ts`) freezes: the order's own lines (title, quantity,
frozen unit price, frozen VAT rate, the VAT category and, for an exempt line, the reason's key, wording, VATEX and Natura codes and legal reference), the VAT breakdown `orderTaxBreakdown`
computes from them, the order's own `billingAddress` as the Art. 226 buyer address (every checkout
order carries one, chosen at checkout — "same as shipping" by default, so a digital-only order,
which has no ship-to address at all, is still invoiced to someone), the seller's own identity (`operatorIdentity()` from the [`site`](./site.md#operator-identity) module), and the order's own frozen
`currency`/`orderNumber`/`locale`.
`issueCreditNote` (`services/issue-credit-note.ts`) freezes one credit note per REFUND
(`PAYMENT_REFUNDED` carries `refundId`, this refund's `amount`, `full`, and — for a return — the
`goods` it pays back). A full refund mirrors the invoice it corrects wholesale. A partial one
carries only the refunded share: `src/modules/invoicing/domain/credit-shares.ts` spreads the
amount over the invoice's rows, one line per returned product (a goodwill refund: one per category and rate), and the VAT is extracted the way the
invoice's own was — so the credit note reconciles to the cent and only ever names rates the
invoice charged. What each rate weighs depends on the refund:

| Refund                                              | Weights                                                                                                                  | Why                                                                                                                    |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| For specific goods (a return)                       | the returned lines at their own rates (matched by `productId`), plus the refunded delivery split as the invoice split it | VAT Directive Art. 90: the goods that came back reduce the taxable amount at the rate they were sold at                |
| Tied to no goods (goodwill, cancellation remainder) | every row, by what it has left                                                                                           | the pro-rata rule for a price reduction across a mixed-rate invoice, taken from what is left so no row goes below zero |

A handling deduction, or an earlier partial refund that left less to return, makes the refund
smaller than its goods: the weights then split what was actually refunded. An order
refunded in parts therefore has several credit notes; `refundId` is unique, which is what makes a
redelivered event issue nothing twice.

A refund made in the provider's own dashboard is imported by `payments` as a settled refund of reason
`external`, so it gets a credit note like any other (no lines: the note splits pro rata).

Both are idempotent the same way: a unique index (`model.ts`: invoices on `orderId` while `status` is
`issued`, credit notes on `refundId` where there is one) is what actually guarantees "at most one", not the listener's own read-then-insert — a redelivered event, or two
writers racing the same order, both attempt the insert. The number is allocated and the document
inserted in one transaction, so the loser's duplicate-key error aborts it, the number goes back to
the counter, and the loser reads the row the winner wrote (`services/issue-invoice.ts`). The two
series therefore have no gaps (VAT Directive Art. 226(2); a credit note is an invoice in law,
Art. 219), unlike `orderNumber`, which is a label (`orders/services/order-numbering.ts`).

The number's year is the year of the document's own `issuedAt` on the shop's calendar
(`NODE_SHOP_TIMEZONE`, [orders](./orders.md#configuration)), taken from the very instant that is stored,
so a sale at 00:30 on 1 January in Rome starts the new series instead of ending the old one. The
zone is frozen on the document as `timezone`, next to `issuedAt`, and the printed date is rendered
from it, never from today's setting: a legal document reads the same day on every render, whatever
`NODE_SHOP_TIMEZONE` says later. A credit note carries its invoice's zone.

`invoicingService.moneyBuckets` sums invoices, debit notes (added to what was invoiced) and credit notes per currency and shop-local bucket by
`issuedAt` (indexed). It is where every money figure of [`stats`](./stats.md) comes from: the
documents are frozen and dated, and carry the VAT and shipping split a payment's refund does not.

A listener failure is logged by `emitDomainEvent` and never rolls back the write that triggered
it: an order that reached `paid` stays `paid` whether or not its invoice freeze succeeded, so an
invoice can be missing, but a number is never skipped.

## Invoice or sale record {#kinds}

Every paid order keeps a frozen record built like an invoice. It is one of six **kinds**:

| Kind            | What it is                                                                                                                                                               | Numbered                             | Sent to the network |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ | ------------------- |
| `invoice`       | The fiscal invoice                                                                                                                                                       | yes, gap-free, its own yearly series | yes                 |
| `sale_record`   | A non-fiscal record of a sale the shop does not invoice                                                                                                                  | yes, its own series                  | no                  |
| `credit_note`   | The fiscal reversal of an invoice                                                                                                                                        | yes, its own series                  | yes                 |
| `credit_record` | The non-fiscal reversal of a sale record; its number is the sale record's number plus a sequence (its return code, unique: two issued together cannot take the same one) | no                                   | no                  |
| `debit_note`    | The fiscal cancellation of a credit note (a TD05), [made by staff](#reversing-a-credit-note)                                                                             | yes, the invoice series              | yes                 |
| `debit_record`  | The non-fiscal cancellation of a credit record; its number is the next value of the sale record's own counter (`returnSequence`), which its credit records take too      | no                                   | no                  |

A paid order gets an `invoice` when the shop's consumer policy says `always`, when the buyer gave a VAT number,
or when the buyer ticked "I want an invoice" at checkout (a consumer who asks gets one even where the policy says
`never`). Otherwise it gets a `sale_record`. The choice is `documentKindFor` (`src/modules/invoicing/domain/document-kind.ts`); the policy is
the newest [settings](#settings) entry, and `never` when there is none. A sale record, a credit record and a debit record carry no stamp.
Whether either is a "conto o simile documento" for the stamp is a question for the shop's accountant:
[Ask your commercialista](../use-the-shop/before-you-sell.md#ask-your-commercialista).

The documents freeze the buyer's IDs the billing address carried at checkout: the tax code, the VAT number and the e-invoice address.

## Settings {#settings}

`GET /invoicing/settings` (staff, `readAll:InvoicingSetting`), `POST /invoicing/settings` (`create:InvoicingSetting`,
fresh sign-in) and `GET /invoicing/settings/current` (open to guests: checkout asks before sign-in). An entry holds
the consumer policy (`always`, `on_request`, `never`), the buyer IDs checkout asks for (`askedIds`: `tax_code`,
`vat_number`, `network_address`), the **stop mark** for cross-border digital sales and the PDF's title and notice.
Entries are **dated and add-only**: the newest is in force, who added it and when is the log. `current` never shows the stop mark.

**The starting entry.** `npm run tool -- invoicing:bootstrap` writes the shop country's entry while the store is empty
(Italy: `on_request`, a stop mark of EUR 9,000, the tax code, the VAT number and the e-invoice address asked; the data is `defaults.countries.yaml`); a rerun adds nothing. It runs in `npm run deploy:setup`,
chained after `tax-rules:bootstrap` in the production compose command and the Kubernetes setup Job, and the scenarios seed it
(`blank` too: paying an order reads the policy). Without an entry every sale is a sale record.

## Credit notes: caps, goods and goodwill {#issuing-a-credit-note}

A credit note never takes more than the invoice has left **per VAT row** (category and rate): the invoice's gross there minus
every earlier note's.

- **Goods** (a return): one line per returned product, copied from its invoice line at the row it was sold in, plus the delivery it
  refunds, split the way the invoice split it (VAT Directive Art. 90). A refund below the goods' value spreads the shortfall by value.
  Over a row's room, the rest moves to the rows with room, as a line labelled with the product that was cut; only what no row can take is
  `uncovered`, and then the note is capped. `invoicing.credit_note_short` tells staff (outbox), unless a [double credit](#credited-twice)
  opened instead or the refunds are exactly the whole payment. A product whose whole amount
  moved keeps its line with its units, at €0.00. A note worth €0.00 in all is not issued.
- **Goodwill** (tied to no goods): every row weighs what it collected; over a row's room, the rest moves to the rows with room.
- **"Full" means what is left**, not the invoice's total.

### A credit note by hand {#credit-note-by-hand}

`POST /orders/{id}/credit-notes` (`create:CreditNote`, fresh sign-in): either the returned `goods` (product and quantity) or a
`goodwillAmount`, plus a reason. **No money moves**: use it only when no refund will follow, because a settled refund issues its own credit note. A request over what the
invoice has left is refused (422), never capped: the units of each product, and the money per VAT row. Both are checked while the note
is saved, and each has its own sentence; two notes at the same moment are under [Correcting the buyer](#correcting-the-buyer). The page
for staff: [Issue a credit note yourself](../use-the-shop/when-something-goes-wrong-refunds.md).

### A note by hand, then a refund's note {#credited-twice}

A refund issues its own credit note, so a note issued by hand for the same money or goods credits them twice. When a refund's note
is written and the refunds are still below the payment, `invoicing.credited_twice` (outbox, same transaction) opens one to-do per
order if the new note is in either rule. Reversed notes and `correction` notes never count.

1. **Goods, by count.** For one product, units on notes by hand plus the units the refunds name exceed the units that came back or
   were cancelled before shipping, with both sides above zero. Over the whole order, replaced invoices included. The units come from
   the refund, not from its note: once a correction reissued the invoice without a line, that note can only take money.
2. **The refund names no goods**, and a note issued by hand, goods or goodwill, stands on the current invoice, older than the
   refund's note.

A refund "names goods" when `payment.refunded` carries `goods`: only a return or a cancelled remainder sets it. Nothing opens for a
goods refund after goodwill by hand, for a refund first and a note by hand after (the dialog shows the notes already issued), or for
a refund that got no note (then `credit_note_short`). When all goods come back but the shop kept something (a deduction, dearer
delivery), the refunds stay below the payment and rule 1 opens: that amount should still be invoiced.

| The settled refunds are | "Possible double credit"        | "Credit note smaller than the refund"                                                 |
| ----------------------- | ------------------------------- | ------------------------------------------------------------------------------------- |
| below the payment       | opens by the two rules          | opens, unless the double credit opened for this refund                                |
| exactly the payment     | never opens; an open one closes | never opens; an open one closes                                                       |
| above the payment       | never opens; an open one closes | opens, every note by hand not reversible; an open one stays (the extra money is real) |

Closing needs the invoice at €0.00 too. "The payment" is the total of the order's first invoice; the refunds are the settled ones
only, so money the bank took back is not counted. At "exactly" the two rules stay silent on purpose: notes by hand plus refunds then
pass the invoice, the notes stop at zero, and zero is right.

```mermaid
flowchart TD
    N["A refund settles and its credit note is written"] --> W{"Refunds so far,<br/>against what was paid"}
    W -- exactly --> X["Nothing opens"]
    W -- above --> S["credit_note_short, if the note is short"]
    W -- below --> D{"New note in rule 1 or 2?"}
    D -- yes --> T["invoicing.credited_twice"]
    D -- no --> S
```

The to-do carries each note (number, date, total, whether it was issued by hand, whether staff can reverse it), the units per
product for rule 1, and what the refund left without a note. `credit_note_short` carries the notes by hand that still stand,
so it can offer **Reverse** too.

**Limits.**

- A refund the bank sent back is not in the settled list until it settles again; neither its units nor its amount count. A to-do
  already closed does not reopen.
- The whole payment can be back while the invoice is above €0.00 (a refund that never got its note). An open to-do then stays open.
- Once the whole payment is back nobody is told that the buyer may also have had the goodwill in cash.
- Money the bank took is no refund: €20.00 by hand for a lost chargeback, then €80.00 refunded with no goods named, still opens the
  to-do. Staff resolve it as right.
- A refund that got no note and whose message is replayed after a reversal made room issues a second note.
- On an invoice, a note by hand and a refund's note issued at the same instant on either side of New Year's midnight do not see each
  other: no to-do opens. A sale record has one counter, so it has no such gap.

### Reversing a credit note {#reversing-a-credit-note}

`POST /orders/{id}/credit-notes/{creditNoteId}/reverse` (`create:CreditNote`, fresh sign-in, `Idempotency-Key`) cancels one credit note
with a **debit note**: a numbered document (`debitNotes`, kind `debit_note`, TD05) that mirrors the note's lines, delivery rows, VAT summary and
totals, all positive and recomputed by nothing, so the VAT of the two cancels to the cent. The debit note takes the **invoice series'** next
number (the one a correction takes too, so a reversal racing a category fix conflicts and the loser runs again), its own stamp, the reversed
note's digital sale and, under a provider that sends, its own `transmission`. On a sale record it is a `debit_record` instead: no stamp, never sent,
numbered by the next value of the sale record's own counter (`returnSequence`), which credit records take too. Both record paths write the sale
record first, so two of them racing for one sequence conflict.

- **Which notes.** Only a note issued by hand, on the live invoice, not reversed yet, while all three hold
  (`reversalRefusalOf`, `domain/reversal.ts`; `reversible` on the document row):
    1. It is **goodwill** (a note with no goods), or a **duplicate**: a note for returned goods with a product that a refund for
       goods credited too, in more units than the returns show came back or were cancelled before shipping (the count of
       [double credit](#credited-twice)). Any other note for returned goods is never reversed, even when all of it spilled onto
       other rows: its goods lines retag with their product and its spill lines stay.
    2. **The whole payment is not back.** A refund counts from the moment it is opened, and one the bank sent back stays
       counted. Money a lost dispute took is no refund.
    3. **No refund's own note is on its way**: no settled refund is without a note while the live invoice has something left.
       Only until the order's first debit note: a refund that found the invoice empty gets no note, ever, and a reversal gives
       the invoice room again.

    A refund-backed note's money went back to the buyer, and a correction's note belongs to an invoice already gone. Each
    refusal answers 409 `ORDER_CREDIT_NOTE_NOT_REVERSIBLE`, with its own sentence for points 2 and 3. A note is reversed once
    (`reversesCreditNoteId` is unique): the second answer is 409 `ORDER_CREDIT_NOTE_ALREADY_REVERSED`. Another order's note is
    404 `ORDER_CREDIT_NOTE_NOT_ISSUED`. The rule is judged again inside the reversal's transaction, so two reversals that would
    each leave the other nothing to correct cannot both go through.

```mermaid
flowchart TD
    N["A note by hand on the live invoice,<br/>not reversed"] --> K{"Goodwill,<br/>or goods credited twice?"}
    K -- no --> X["409: not reversible"]
    K -- yes --> W{"Whole payment back?"}
    W -- yes --> Y["409: nothing left to correct"]
    W -- no --> P{"A refund's note<br/>still on its way?"}
    P -- yes --> Z["409: try again"]
    P -- no --> R["Debit note"]
```

- **What is left.** `findCreditNotesByInvoiceId` leaves out the notes a debit note reversed. A debit note mirrors its note, so leaving the
  note out is the same as adding the debit note back, and the four readers of what an invoice has left (a credit by hand, a refund's credit note, a
  correction, the stats) are right without knowing debit notes exist.
- **Any day.** Reversing is allowed after the goodwill VAT window too; the order page says when it ended.
- **The record.** Timeline `debit_note_issued` / `debit_record_issued` (`debitNoteId`, `number`, `creditNoteId`, `creditNoteNumber`), audit
  `admin.credit_note.reversed`, a `stamp_outside_sdi` row when a stamped debit note goes abroad outside SdI.
- **Reading it.** `GET /orders/{id}/debit-notes` and `GET /orders/{id}/debit-notes/{debitNoteId}` (the PDF) answer like the credit-note
  routes, with the same rule on who may see them; a staff download is audited as `admin.debit_note.viewed`.

#### What to issue again {#what-to-issue-again}

A reversal gives the invoice all the note took, though only what the refunds returned has to stay off it. So a `reversible` row
also says what staff issue again by hand, worked out as the rows are read (`domain/issue-again.ts`). The window reads them when
it opens and again at the press; after the reversal the order page keeps what is to be issued again in a notice above **Issue
credit note**, until its **Done** button or, when it asks for one thing only, until a note is issued.

The rule: goods credited by hand that no settled refund pays for stay credited, and staff issue again those of this note, plus
the refunds' money that is on no note.

- A unit credited by hand is **unpaid** when no settled refund pays for it: all of a product's units when no refund names it,
  else those that came back beyond what the refunds name, at most the units by hand. Every note by hand counts, on any invoice.
- **Due** is the settled refunds, plus the unpaid units' value as far as the refunds that name no goods do not cover it, less
  the totals of every other note, on any invoice, a correction's left out.

| Field              | What it says                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `duplicate.units`  | On a duplicate only: per product, how many were credited and how many came back or were cancelled before shipping.                                                                                                                                                                                                                                                                                                                                                            |
| `issueAgain`       | Goods: this note's unpaid units, less those the other notes by hand hold, as far as the order has units left (sold on the first invoice, less the units on all other notes). Listed whatever is due. Then the goods of each settled refund that got no note, oldest first, when their value at the first invoice's prices is exactly the refund's amount, it fits in what is still due, and the units are back, on no note, and left. A refund is listed whole or not at all. |
| `issueAgainAmount` | As goodwill: what is still due after the goods above. Never below €0.00.                                                                                                                                                                                                                                                                                                                                                                                                      |
| `accountantFirst`  | Why to ask the accountant before reversing, below. Empty when there is no reason.                                                                                                                                                                                                                                                                                                                                                                                             |

| `accountantFirst` | When                                                                                                                                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `moved_rate`      | A refund of goods has its note on the live invoice, and that note holds an amount with no product, or the refund names a product the invoice no longer lists. Only when the invoices have two or more VAT rows.     |
| `several_rates`   | Something is to be issued again as goodwill and the live invoice has two or more VAT rows.                                                                                                                          |
| `bank_kept`       | A lost dispute left money with the bank; the amount does not count it.                                                                                                                                              |
| `other_notes`     | Nothing is to be issued again as goodwill, a refund of the order has settled, and another note by hand still stands, on any invoice. A correction reissues without what such a note took, so the amount may be low. |

On the worked example, a €100 lamp at 22 % and four books at 10 %, €160 in all: the lamp credited by hand, then returned and
refunded (its note €60, on the books' row). Reversing the note by hand leaves the invoice at €100, so €40 is issued again as
goodwill, and €60 stays invoiced.

**Limits.**

- The app cannot know a return nobody recorded: the window shows the counts and staff stop if another item really came back.
- With `moved_rate` the reversal repairs the total, not the VAT rate. With `several_rates` the goodwill issued again is split
  over the rows as any goodwill is, so the VAT may come out a little off.
- The amount cannot see a separate, genuine goodwill: the window says so.
- **Another goodwill note that still stands** is taken as covering the refunds (`other_notes` at €0.00). Goodwill €100 and €60,
  then a lamp refunded €100 with no note: reversing the €60 says nothing is to be issued again.
- **A refund the bank sent back, until it settles again**: its units are back but no settled refund pays for them, so goods by
  hand can pass for a real credit, and the invoice can end off by at most that refund. Three lamps, two by hand, two returns
  refunded €117 and €122, the second bounced: reversing says "Lamp ×1", and €122 stays invoiced where €127 is right.
- **A refund opened but not settled yet does not count.** Three lamps, two by hand on one note, both returned, one refund
  settled and the other on its way: reversing says "Lamp ×1". When the second settles, the invoice stands at €0.00 where
  €122.00 is right, and the "Possible double credit" to-do opens. Reverse the new note as well, when the to-do opens: the
  invoice is back at €122.00.
- **A second reversal on an order with a return that had no refund**: the app cannot tell the goods issued again after the first
  from goods credited for that return, and asks for too much. Two lamps, goodwill €10 and €234, one lamp refunded €122 and
  €10 refunded with no goods, the other lamp back with no refund: reversing the €234 is right; reversing the €10 next says
  "Lamp ×1" again, and the invoice ends at €0 where €112 is right.
- **Goods by hand and a refund that names no goods**: the app counts the larger of the two, so a refund that was a separate
  courtesy leaves the amount too low by at most that refund. A lamp and three books by hand (€145), two books refunded (€30)
  and €50 refunded with no goods: "Lamp ×1" and €15.
- Goods credited by hand that empty the invoice, then a return whose refund gets no note: never a duplicate, because that
  refund credited nothing. No **Reverse**; the to-do sends staff to the accountant.
- A note by hand on a replaced invoice cannot be reversed, and its total is taken as off the invoice (`other_notes`).
- With `bank_kept` the amount can be too low.
- A refund and a reversal in the same instant on an invoice write two different counters, so neither runs again: a reversal can
  pass just as the refund that completes the payment settles, or miss that refund's note. Once the order has a debit note
  point 3 no longer waits, so just before a refund's note is written the amount can be too high.
- The notice on the order page is lost on leaving or reloading it.

### Fix a line's VAT category {#line-category}

`POST /orders/{id}/invoice/line-category` (`create:CreditNote`, fresh sign-in) is the fix for `tax_category_review`: a line taxed at
checkout became 0 % before the money arrived, and the shop must say which kind of 0 %. One step cancels the invoice and issues a new
one with the line at 0 % under the picked category (its gross kept, net and VAT re-split), and the order's own line follows in the
same transaction. `E` and its reason are for whoever holds `read:TaxRule` (today the administrator); anybody else may pick `Z` only.
The server checks the reason against the invoice's own day: reasons never end, so today's list holds every key in force on it.

The fix is **refused** (409 `ORDER_INVOICE_LINE_ALREADY_DISCOUNTED`) when an amount with no product sits on the fixed product's VAT row: a line
without `productId` on one of the live invoice's credit notes (goodwill, a refund with no goods, a return note's spill) or an adjustment line of
the live invoice itself. A line carrying a product retags with it, so a return note's goods lines never block; only its spill does. Nothing is written: the invoice, the
order line and the counters stay as they were, and the refusal writes `invoicing.line_category_blocked` through the outbox in a transaction of its own.
**What the refusal and the review say** depends on what blocks:

- **Every blocker is a note with no goods and no refund behind it:** the three steps below, naming each note and its full amount.
  Once the whole payment was refunded there is nothing to reverse.
- **Any other blocker** (a refund-backed note, a note with goods, the adjustment line): no steps, also for a note with goods the
  order page offers to [reverse](#reversing-a-credit-note) as a duplicate. Staff ask the accountant before they reverse anything;
  the repair is made outside the app, and this fix stays refused here even after it, because the app cannot record it.

The review `line_category_blocked` is linked to the order and the line's product, so each line has its own. A later refusal of the same
line with other figures replaces it. Staff close it by hand, also after a fix that goes through: the last step is still to do.

**The repair is three steps, in this order:** [Reverse](#reversing-a-credit-note) each credit note, fix the category, then **Issue credit note**
again for its full amount (today's goodwill note; no new field). On the worked example, €100 at 22 % with a €20 goodwill note and a fix to `Z`:
without the refusal the VAT across the four documents would be -€3.62; with the three steps the VAT across all six documents nets to zero (±€0.01).

### A reissue with an adjustment {#reissue-adjustment}

When a credit note took more or less than the returned units were worth, the reissue keeps the books exact with **one adjustment line
per VAT row** that makes the row come out at its room (negative where a deduction took more, positive where a credited unit was worth
less). `invoicing.invoice_reissued_adjusted` (outbox) opens a to-do for the staff who issue credit notes: have the accountant check it.

## Stamp duty {#stamp-duty}

A document freezes the stamp duty when the VAT-free amount of the lines whose Natura code the country's stamp rule names reaches
its threshold (`src/modules/invoicing/domain/stamp.ts`; the rule is the country's data in `tax-rules`). N3.1 and N3.2 are in no default rule.

- **It prints only once SdI accepted the invoice.** A PDF downloaded before then shows no stamp line and no "copy of the e-invoice" line, and keeps
  neither until the nightly PDF reaper removes it (`NODE_INVOICE_PDF_RETENTION_DAYS`, 30 by default).
- **A stamp that did not go through SdI** (an invoice, credit note, debit note or reissue to a buyer abroad, or a provider that does not send
  through SdI) opens the `stamp_outside_sdi` review for the staff who issue credit notes (`invoicing.stamp_outside_sdi`, outbox). Staff ask
  the shop's accountant how the stamp duty on that document is paid.
- **`GET /stats/stamp-duty?year=YYYY`** (`read:Stats`) answers the year's four quarters, each with two figures: "via SdI" (accepted by
  the network, a credit note's and a debit note's own stamps added) and "frozen, not sent" (every other frozen stamp). The module [`stats`](./stats.md) owns the read.

## Cross-border digital sales {#digital}

A sale counts toward the EU-wide threshold of EUR 10 000 when it carries digital content (a line that ships nothing) to a consumer
(no buyer VAT number) in another EU member state than the seller's. Goods never count today: they ship inside the shop's own country
by default. the module's own cases pin the rule (`src/modules/invoicing/cases/`); the EU list and the threshold
are `shared/rules/vat.yaml`. Widening ship-to changes what counts: [LEGAL TEXT NEEDED: what then counts toward the threshold. Who writes it: the shop's accountant. Lorem ipsum dolor sit amet, consectetur adipiscing elit.]

`invoicing` publishes the count; `cart` asks it at checkout (`CART_DIGITAL_CROSS_BORDER_PAUSED`, in [cart-checkout](./cart-checkout.md#digital-sales-across-a-border)).
At issue, a count at or over 90 % of the stop mark emits `invoicing.digital_cross_border_near_pause` (outbox, in the issuing transaction;
the open to-do's dedupe stops repeats).

## To-dos and who is told {#who-is-told}

| Review reason                     | Opened by                                   | Routed to                    |
| --------------------------------- | ------------------------------------------- | ---------------------------- |
| `credit_note_short`               | `invoicing.credit_note_short`               | `CreditNoteIssuing`          |
| `credited_twice`                  | `invoicing.credited_twice`                  | `CreditNoteIssuing`          |
| `einvoice_rejected`               | `invoicing.einvoice_rejected`               | `OrderEditing`               |
| `digital_cross_border_near_pause` | `invoicing.digital_cross_border_near_pause` | `InvoicingSettingManagement` |
| `invoice_reissue_review`          | `invoicing.invoice_reissued_adjusted`       | `CreditNoteIssuing`          |
| `line_category_blocked`           | `invoicing.line_category_blocked`           | `CreditNoteIssuing`          |
| `stamp_outside_sdi`               | `invoicing.stamp_outside_sdi`               | `CreditNoteIssuing`          |

`tax_category_review` is opened by the orders event `order.line_category_unresolved` and closed by [the line-category fix](#line-category)
(routed to `CreditNoteIssuing`). The two digital reviews that other modules open (`digital_cross_border_paused`, `digital_country_unverified`)
are on [cart-checkout](./cart-checkout.md) and [payments](./payments-settlement.md). Mails: none added or changed.

## Correcting the buyer {#correcting-the-buyer}

An invoice is a numbered legal record and is never edited. When staff correct who an order is
invoiced to (`PUT /orders/{id}/billing-address`, [orders](./orders.md#correcting-the-billing-address)),
the invoice is cancelled and issued again: the law treats a change to an invoice as a new document that
points back to the old one (VAT Directive Art. 219), and in Italy that is a credit note for what is still
invoiced and then a new invoice (DPR 633/72 art. 26). No money moves.

`orders` writes the address and announces `order.billing_corrected` through the outbox, in the same
transaction. `correctInvoice` (`services/correct-invoice.ts`) reacts, in one transaction:

1. a credit note with `reason: correction`, no `refundId`, carrying the OLD buyer, since it reproduces
   what it cancels and prints "this credit note cancels invoice N";
2. the old invoice flips to `status: corrected`;
3. a new invoice with the same figures, the corrected buyer (and VAT number) and today's seller;
4. an `invoice_corrected` row on the order's timeline.

| Situation                                 | What happens                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No invoice yet (an unpaid order)          | Nothing. The future invoice freezes the corrected address.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Nothing credited yet                      | The credit note and the new invoice copy the invoice exactly.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Partly refunded already                   | Only what is still invoiced is cancelled and reissued: the invoice minus its credit notes, per VAT row (`domain/remainder.ts`). The new invoice keeps the goods lines that are left, with the units still invoiced, and delivery per row; where a credit note took more or less from a row than its returned units were worth, **one adjustment line per row** (titled "Remainder of invoice N (goods as listed there), after credit notes M1, M2"; negative or positive) brings the row to its room, since a line must say what was supplied (Art. 226(6)). `replacesInvoiceId` names the invoice it replaces (EN 16931 BT-25). |
| Already fully credited                    | Nothing is issued: there is nothing left to cancel. The order's address still changes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| A later refund                            | Credits the LIVE invoice (`findInvoiceForOrder` reads `status: issued`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Two corrections                           | Two pairs of documents; only the last invoice is live.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Order with no billing address (a walk-in) | The credit note has no buyer block; the new invoice gets one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**One live invoice per order.** The unique index on `orderId` is partial, on `status: 'issued'`. A
partial index accepts only positive filters, which is why the live invoice is marked `issued` and
not "not cancelled". The credit notes' `refundId` index is partial on `refundId` existing, so a
refund-less correction does not collide with another.

**A refund settling at the same moment.** What is still invoiced is read inside the correction's transaction, and
a refund's credit note re-reads its invoice in its own (`status: issued`). Both write the credit-note counter, so
the two conflict and the loser runs again: a correction then sees the refund's credit note and cancels only the
rest, and a refund that finds its invoice already cancelled throws, so the outbox retries it against the new one.
The same money is never credited twice.

**Two notes by hand at the same moment.** The units and the money left are both read inside the note's own
transaction. Every note takes a number, so two saved at once write the same counter and conflict: the yearly credit-note counter for an
invoice, `returnSequence` for a sale record. The loser runs again from the top, sees the winner's note and is refused if nothing is left.
The limit: two requests on either side of New Year's midnight take numbers from two years' counters, so on an invoice they do not
collide, and both can pass.

**At-least-once.** The outbox may deliver the event twice, and a second delivery would burn two numbers of a
gap-free series. The event's id is stored on the credit note as `correctionKey`, behind a partial
unique index: the repeat aborts its transaction, gives both numbers back, and reads the first one's
row. A correction that finds its invoice already cancelled by another throws, so the outbox retries
it against the newer invoice.

The buyer's VAT number lives on the order's billing address and on the invoice's buyer block, both
encrypted like the rest of the address (`reencrypt` covers it). The shared checkout schema is not
touched: a business buyer at checkout, with a VIES check and reverse charge, is a separate follow-up.

::: warning Deploy
The index on `invoices.orderId` changed from unique to partial-unique, and two credit-note indexes
became partial: run `npm run db:sync` on each database. Invoices issued before this change have no
`status`: reseed pre-release databases.
:::

## Who can do what

Every rule this module declares and who holds it, role by role.

<!-- permissions:start -->

| Rule                       | Set                          | `guest` | `unverified` | `customer` | `manager` | `warehouse` | `support` | `editor` | `moderator` | `admin` | `operator` | Credential | What it lets them do                                                                            |
| -------------------------- | ---------------------------- | ------- | ------------ | ---------- | --------- | ----------- | --------- | -------- | ----------- | ------- | ---------- | ---------- | ----------------------------------------------------------------------------------------------- |
| `create:CreditNote`        | `CreditNoteIssuing`          | —       | —            | —          | —         | —           | —         | —        | ✅ ⚡c      | ✅ ⚡c  | —          | —          | Issue a credit note by hand, reverse a credit note, or fix a line's VAT category on an invoice. |
| `read:InvoicingSetting`    | `InvoicingSettingStorefront` | ✅      | ✅           | ✅         | ✅        | ✅          | ✅        | ✅       | ✅          | ✅      | —          | ✅         | Read what checkout needs of the invoicing settings (the policy and the IDs asked for).          |
| `readAll:InvoicingSetting` | `InvoicingSettingDisplay`    | —       | —            | —          | —         | —           | —         | —        | —           | ✅      | —          | ✅         | List the invoicing settings, the stop mark included.                                            |
| `create:InvoicingSetting`  | `InvoicingSettingManagement` | —       | —            | —          | —         | —           | —         | —        | —           | ✅ ⚡c  | —          | —          | Add an invoicing setting entry.                                                                 |

✅ held · `own` only the caller’s own rows · ⚡c / ⚡s needs a freshly proved session (critical / sensitive) ·
Credential: ✅ when an API key or a personal token can hold the rule, ✅ not `kind` when that kind cannot, — when none can (a tier without a credential module makes none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.generated.yaml`, asked of the
evaluator — [Authorization](../understand/authorization.md) explains the model.

<!-- permissions:end -->

## Downloading a document

`GET /orders/{id}/invoice`, `GET /orders/{id}/credit-notes/{creditNoteId}` and `GET /orders/{id}/debit-notes/{debitNoteId}` render on the request
thread and stream the bytes back (`GET /orders/{id}/credit-notes` and `…/debit-notes` list an order's credit and debit notes as
JSON, so a client can pick one): `200` once the document exists, `404` otherwise (`ORDER_INVOICE_NOT_ISSUED` /
`ORDER_CREDIT_NOTE_NOT_ISSUED` / `ORDER_DEBIT_NOTE_NOT_ISSUED`) — for an order that has not reached the fact yet, or because the
freeze failed (see above). Never re-rendered from live config: every render reads the SAME frozen row, byte for
byte, run through the same EJS template (`src/modules/invoicing/templates/documents/invoicing.document.ejs`) every
time.

The invoice template renders fixed markup, so the app generates HTML beyond mail ([the server talking about itself](../understand/defences/disclosure.md#the-server-talking-about-itself)).

**Staff downloads are audited.** A staff download of a PDF records `admin.invoice.viewed` /
`admin.credit_note.viewed` / `admin.debit_note.viewed`, under the document's row id (the number series all restart at 1
each year). The owner's own download records nothing.

**Credit notes need the money, not only the order.** A credit note (and a debit note, which mirrors one) carries the refund amount and the billing
address, so staff other than the buyer must hold `readAll:Payment` as well as the order read: the warehouse
packs everyone's order and is refused the refund list for the same reason, so for it the credit-note list is
empty and a download answers `404 ORDER_CREDIT_NOTE_NOT_ISSUED` (a stranger gets `ORDER_NOT_FOUND`), with a `security.forbidden` audit row.

```mermaid
flowchart TD
    D["GET …/invoice or …/credit-notes/{id}"] --> S{"stored copy?"}
    S -- "yes" --> R["stream the file"]
    S -- "no" --> Q{"render slot free,<br/>or room in the queue (10)?"}
    Q -- "no" --> B["503 + Retry-After<br/>(nothing started)"]
    Q -- "yes" --> C["Chromium render<br/>(30 s total, then killed)"]
    C --> W["write tmp/storage/documents<br/>(temp file + rename)"]
    W --> R
```

**Rendered on the first download, then kept.** An invoice nobody opens costs no Chromium and no
disk. The PDF is written to a private store (`NODE_DOCUMENT_STORE_PATH`, owned by this module's `providers/document-store.ts`, outside the public
directory) and streamed from there for `NODE_INVOICE_PDF_RETENTION_DAYS` (30); the nightly
`reap:invoice-pdfs` deletes files past the window by modification time. `0` stores nothing.

- **Not the record.** The frozen invoice data in Mongo is the legal record; the file is a
  regenerable copy, so it is not backed up. A PDF rendered again after its file was reaped follows
  the CURRENT template: a template change can change how an old invoice looks, never the numbers.
- **A store that fails never fails the download:** an unreadable or unwritable file falls back to
  rendering, with a log line.
- **Plaintext on disk, accepted in writing:** the file holds personal and financial data and is not
  encrypted, like the Mongo data files; at-rest protection is the host's
  ([Secrets at rest](../understand/defences/crypto-and-secrets.md#secrets-at-rest)).
- **Bounded renders.** At most two Chromium processes run at once; up to 10 more renders wait; the
  11th is refused at once with `503` and `Retry-After`, because an unbounded queue is memory and
  held connections a burst can grow at will. One render has 30 seconds in all (launch, load,
  print): past it the browser is closed and the slot freed, and a hung Chromium cannot hold every
  render behind it.

## How the PDF looks {#the-pdf}

One template prints both documents (`templates/documents/invoicing.document.ejs`, plus
`invoicing.document.vat-table.ejs` for the two rate-grouped breakdowns). The design is the
Material look the PHP twin prints: the guebbit logo, `#00838f` for text and `#00bcd4` for bars only.

- **Rows by category and rate.** The VAT table has one row per (category, rate), so a zero-rated and an exempt line
  never share a 0 % row; an `E` row prints the reason's wording, its Natura code and its legal reference under it.
- **"Totale imponibile"** is the taxable total with the delivery in it (the net of goods and shipping), not goods alone.
- **The stamp line and the "copy of the e-invoice" line print only once SdI accepted the invoice**, never on an unsent,
  rejected or sale-record PDF. Their words are [LEGAL TEXT NEEDED: the stamp line and the "copy of the e-invoice" line, IT + EN. Who writes it: the shop's accountant. Lorem ipsum dolor sit amet, consectetur adipiscing elit.]
- **A sale record, a credit record and a debit record** print under their own titles, the first two with a "not an invoice" line; a debit
  record also names the credit record and the sale record it cancels:
  [LEGAL TEXT NEEDED: the sale record's, the credit record's and the debit record's PDF titles and any line printed on them, IT + EN. Who writes it: the shop's accountant. Lorem ipsum dolor sit amet, consectetur adipiscing elit.]
- **Portable on purpose.** CSS 2.1, tables for layout, no web fonts, no script. It prints the same in
  Chromium here and in Dompdf in the twin.
- **The logo travels inside the HTML.** `templates/documents/logo.svg` is read once and passed as a
  `data:` URI, because the renderer refuses every request that is not a `data:` one
  ([PDF pipeline](browser.md#pdf-pipeline)). The guebbit logo stays: the
  user approved the look as it is, so a deployment swaps the file.
- **Backgrounds are printed** (`printBackground: true` in `providers/pdf.ts`): the notice banner,
  the category chips and the totals card are all backgrounds.
- **A credit note** shares the template. Its reversal notice ("reverses invoice N" / "cancels
  invoice N") prints as a tinted banner under the header; an invoice never has one.
- **Every legal field stays:** number, issue date, order number, seller legal name, address and VAT
  number (or "not configured"), the buyer's name, address and VAT number, per line description,
  quantity, unit price excl. VAT, net, rate, EN 16931 category, VAT and total, shipping by rate, the
  VAT summary and the three totals. The footer repeats seller, VAT number and document number on
  every page; it is Chromium's own page footer (`footerTemplate`), because a footer inside the HTML
  prints on a page of its own.
- **Old files keep the old look.** A stored PDF is not re-rendered until it is reaped after
  `NODE_INVOICE_PDF_RETENTION_DAYS`; a regenerated one follows the new template.

## The e-invoicing port {#the-e-invoicing-port}

`providers/index.ts` declares `EInvoicingProvider`, shaped after `payments/providers` (one
interface, one shipped implementation, an env var choosing between them): `pdf`
(`providers/pdf.ts`) is the only one this boilerplate ships, rendering through the
EJS + Puppeteer pipeline (`renderHtmlToPdf`, from [`browser`](./browser.md)). The port has three
calls:

| Call                | What it does                                                                                                                                                    |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `render(document)`  | The PDF bytes the buyer downloads. A pure render: it runs again on every download that finds no stored copy (always, with `NODE_INVOICE_PDF_RETENTION_DAYS=0`). |
| `send(document)`    | Hands a fiscal document to the network and answers its state: `accepted`, `pending`, `rejected` (with a kind) or `not_sent` (the PDF provider sends nothing).   |
| `status(networkId)` | Asks the network where a sent document stands.                                                                                                                  |

An adapter also says `sendsThroughSdi`: whether its network is Italy's SdI. That decides whether a
stamp counts as paid through SdI (see [Stamp duty](#stamp-duty)).

**Only a fiscal document is sent.** An invoice, a credit note and a debit note carry a `transmission` (status,
attempts, the network's id and, on a rejection, its kind and words). A sale record, a credit record and a
debit record carry none. The port's `EInvoicingDocumentKind` has `debitNote` and `debitRecord`; **every national adapter must map `debitNote` to its network's
debit-note type** (TD05 on SdI), and a `debitOf` block names the invoice and the credit note it cancels.

**The sweep.** `sweep:einvoices` (every 15 minutes) sends what has no answer yet and asks the network again about
what it is still deciding. It is not sent inline at issue: a slow network never holds a payment. One document that fails never stops the rest, but a run in which any send or check failed **ends failed** (the job's red streak alerts) and the document stays pending for the next run.

**A rejection** opens a to-do for staff (`invoicing.einvoice_rejected`, outbox, written with the
rejection in one transaction). Its kind decides what staff do:

- `never_issued`: a data problem the network refused to take. Fix it, then **send again** from the order page
  (`POST /orders/{id}/documents/{documentId}/send`): the same number and date go out again.
  Any other document answers `409 ORDER_DOCUMENT_NOT_SENDABLE`.
- `refused_by_buyer`: the buyer's side said no. Correct the billing address; the invoice is cancelled and reissued
  ([Correcting the buyer](#correcting-the-buyer)).

**Writing a national adapter.** An adapter for SdI implements the three calls over the provider's API, registers
itself in `providers/registry.ts`, and sets `sendsThroughSdi: true`. It maps the provider's status words onto
`TransmissionOutcome` and puts the provider's own wording in `rejectionReason`. It never writes to Mongo: the module
keeps the state. The development double (`scenarios/support/doubles/invoicing/levers.ts`) answers what a test told it.

### Reading the documents {#documents}

`GET /orders/{id}/documents` lists every document of an order for staff
(`readAll:Payment`): kind, number, date, total, transmission and whether sending again would work; a credit note's row also says
why it was issued (`reason`) and whether staff may reverse it (`reversible`). It also names the products the note took
back with their units (`goods`, empty when it names none; a refund's product the live invoice no longer lists is left out,
see [double credit](#credited-twice)) and whether a debit note cancelled it (`reversed`, not `reversible`). The item route
reads one. They are the staff view; the shopper's own `invoice`, `credit-notes` and `debit-notes` routes are separate.

## The order timeline

Issuing an invoice writes `invoice_issued` (`invoiceId`, `number`) and a credit note
`credit_note_issued` (`creditNoteId`, `number`, `refundId`) on the order's
[timeline](./orders.md#the-timeline), in the same transaction as the document. The race's loser
aborts both, so each document leaves exactly one row. A reversal writes `debit_note_issued` (or `debit_record_issued`; `debitNoteId`, `number`,
`creditNoteId`, `creditNoteNumber`), visible to the buyer. A correction writes one `invoice_corrected`
(`invoiceId`, `number`, `creditNoteId`, `creditNoteNumber`), visible to the buyer, who is the one
holding the documents.

## Configuration

| Variable                             | Default                 | Meaning                                                                                                     |
| ------------------------------------ | ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| `NODE_EINVOICING_PROVIDER`           | `pdf`                   | Which e-invoicing provider renders a document — see above                                                   |
| `NODE_INVOICING_RATE_LIMIT_MAX`      | —                       | Per-account budget: see [the rate-limit budgets](../understand/security.md#the-rate-limit-budgets)          |
| `NODE_INVOICE_PDF_RETENTION_DAYS`    | `30`                    | Days a rendered PDF is kept for the next download; `0` stores nothing                                       |
| `NODE_INVOICE_BUYER_RETENTION_YEARS` | `10`                    | Years after the end of the issue year that the buyer block stays on a document; see [Retention](#retention) |
| `NODE_DOCUMENT_STORE_PATH`           | `tmp/storage/documents` | Where those PDFs live — private, plaintext, regenerable; mount a volume                                     |

The seller's identity (legal name, VAT number, address) is [`site`'s](./site.md#operator-identity), and
this module requires `NODE_LEGAL_NAME`, `_STREET`, `_CITY`, `_ZIP` and `_COUNTRY` at boot (`site` leaves them
optional): the withdrawal notice prints it too, and `orders` cannot import this module. Every getter is read fresh
per call, so a correction needs no restart. It reaches only the documents issued after it: an
invoice keeps the seller it was issued with, and a credit note copies the invoice's.

## Retention

The numbered document is the tax record; the buyer on it is not needed forever. The nightly
`reap:invoices` blanks an invoice's, credit note's or debit note's buyer block once
`NODE_INVOICE_BUYER_RETENTION_YEARS` (10) years have passed, counted from the end of the issue
year in the document's frozen time zone. A credit note or debit note runs on its own issue date.

- **Blanked:** `billingAddress` is unset and `buyerErasedAt` is set. The PDF prints one line saying
  the buyer's data was removed after the legal period.
- **Kept:** the number, dates, seller, lines, every amount, `orderId`, and a credit note's link to
  its invoice. Stats and the numbering series are unaffected.
- **Cached PDF:** `removeDocument` deletes `invoice-<id>.pdf` / `credit-note-<id>.pdf` / `debit-note-<id>.pdf` at once,
  instead of waiting for `reap:invoice-pdfs`.
- **Idempotent:** a document without a buyer block is not a candidate, so a second run finds
  nothing, and `reencrypt` already skips it.

The rule and the reasoning are in [Invoices: the tax clock](../understand/data-retention-orders.md#invoices-the-tax-clock).

## VAT rounding and the net unit price

Two rules, both from the law rather than taste, both decided once in `orders/domain/tax.ts`.

- **VAT is rounded once per rate** (EN 16931 BR-CO-17). Each rate's taxable total — goods AND its
  share of shipping — has its VAT extracted and rounded a single time. It is never the sum of
  per-line rounded amounts: three 0.10 lines at 22% owe `round(0.30 x 0.22/1.22)` = 0.05, where
  rounding each line first would bill 0.06.
- **Amounts are decimal text.** `grandTotal` of an invoice, a credit note and the export is a string at the currency's places (`"105"` JPY); a credit note's `taxSummary` rows are padded the same way. Rates stay numbers.
- **The printed unit price is net** (VAT Directive Art. 226(8): "the unit price exclusive of
  VAT"). The frozen `unitPrice` stays what the customer was charged (gross); the document divides
  the rate back out and prints it with two places beyond the currency's own, because a net price is
  rarely a whole cent (19.90 at 22% is 16.3115).

```mermaid
flowchart LR
    G["gross per line<br/><i>price x quantity</i>"] --> R["per rate:<br/>goods + shipping share"]
    R -->|"extract + round ONCE"| T["rate's VAT"]
    T -->|"apportion, by gross"| SG["goods VAT / shipping VAT"]
    SG -->|"apportion, by gross"| L["each line's VAT"]
```

Prices are gross, so the extraction is `gross x rate / (1 + rate)`, not `net x rate`. Each rate's
`net + VAT` therefore equals what was charged to the minor unit, and the line figures, the
per-rate rows and the totals add up exactly — `apportion` hands leftover minor units to the
largest weight. The line rows on a printed document are re-derived from the frozen
`taxSummary` and `shippingByRate` (`lineTaxFromRateTotals`), so a stored invoice needs no new
field.

Credit notes follow the same rule: a full refund mirrors the invoice's frozen figures; a partial
one is split across the rates of what it pays back, and each rate's share has its VAT extracted and rounded
once (`services/figures.ts`). Several partial notes each round their own share, so their
VAT can differ from the invoice's by a minor unit in total; every document is self-consistent.

## Per-rate VAT, and where shipping's own split goes

`orders/domain/tax.ts`'s `orderTaxBreakdown` answers three questions from the same pass over an
order's frozen lines, not three separate ones:

- **Per line** (`lines[]`) — goods only, what `netTotal` sums. `taxTotal` does not stay goods-only:
  it folds in shipping's own apportioned tax on top of the lines' — see `shippingNetAmount`/
  `shippingTaxAmount` below for the goods/shipping split `netTotal` keeps but `taxTotal` doesn't.
- **Shipping's own split** (`shippingNetAmount`/`shippingTaxAmount`) — delivery carries no VAT
  rate of its own; it is taxed as ancillary to what it delivers, apportioned pro-rata across the
  lines by their own gross value (`apportion`, the same "remainder to the largest weight" rule
  `domain-primitives/money.ts` has), then taxed at _each line's own rate_. Two lines at different rates
  split shipping's cost between them and pay two different amounts of tax on their own halves.
- **Per rate** (`taxSummary[]`) — one row per DISTINCT rate charged on the order, goods and
  shipping folded into the same row, since shipping was never a rate of its own to begin with.
  This is what an invoice actually has to print: a customer does not care which line shipping's
  22%-taxed share came from, only that the 22% column reconciles.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 40}}}%%
flowchart LR
    L1["line @ 22%"] --> R22["taxSummary<br/><i>rate 0.22</i>"]
    L2["line @ 10%"] --> R10["taxSummary<br/><i>rate 0.10</i>"]
    S["shippingCost"] -->|apportion, by gross value| SA["share @ 22%"] --> R22
    S -->|apportion, by gross value| SB["share @ 10%"] --> R10

    classDef row fill:#dcfce7,stroke:#16a34a,color:#111827;
    class R22,R10 row;
```

VAT is rounded ONCE per rate, on that rate's whole gross total (EN 16931 BR-CO-17), and only then
split down to shipping and lines by the same `apportion` rule. Summing per-line rounded amounts
would drift: three 0.10 lines at 22% carry 0.05 of VAT, not 0.06. The order response and the
invoice call the same function, so they cannot disagree.

Reconciliation is exact, in integer minor units, never approximated: summed `taxSummary.netAmount`
is `netTotal + shippingNetAmount`, summed `taxAmount` is `taxTotal`, and summed `grossAmount` is
the order's own `totalPrice` — `orders/tests/unit/tax.test.ts` asserts both reconciliations with a
fixed multi-rate, multi-line example each, not a single hand-picked total.

**Shipping that follows no line.** When no shipped line has a value (every shipped item is free, so
`apportion` gives every line zero), shipping is a service of its own at the **standard rate**, added
to that rate's row: a free sample plus a €20 download at 22 % plus €5 shipping gives one 22 % row of
€25.00 with €0.90 of shipping VAT. The standard rate is the one frozen on the order at checkout
(`standardTaxRate`, internal, never on the wire), so an order placed before a rate change keeps its
own figures, and `issue-invoice.ts` passes it to `orderTaxBreakdown`. The credit note's breakdown
carries no shipping of its own (it is already folded into the rate rows), so it passes none. This
reading is best-effort research that no accountant has reviewed: see the alert on the docs home.

The invoice needs a fourth shape `orderTaxBreakdown` also returns but the wire contract never
sees: `shippingByRate`, shipping's slice of `taxSummary` broken back OUT per rate — "shipping,
taxed at 22%: €4.10 net, €0.90 tax" as its own printed row. `model.ts` does not copy it onto a
serialized order. `invoicing`'s `issue-invoice.ts` and `services/figures.ts` call
`orderTaxBreakdown` and freeze `shippingByRate` onto the invoicing document; `emails.ts`, `render.ts`
and `domain/credit-shares.ts` read it from there.

## VAT category codes {#vat-category-codes}

EN 16931's category codes distinguish a 0%-rated line (`Z`) from an exempt one (`E`) — a
distinction `products`' `taxClass` enum (`reduced`/`zero`) alone cannot make, since `zero` covers
both reasons. A product at 0 % names its own `vatCategory` (`Z` or `E`) and, for `E`, a
`vatExemptionReason` (a key of the country's reasons); checkout freezes both onto the order line,
and the invoice copies them. A taxed line is `S` and carries neither.

- **Where it lives.** The order line's frozen `vatCategory` and reason; `taxCategoryCode()` in
  `emails.ts` only turns it into the EN 16931 code.
- **At payment.** The category follows the rate (`src/modules/orders/services/tax-point.ts`): a line that was
  taxed at checkout and is 0 % on the day the money arrived is `Z` or `E` only once staff say which
  (`order.line_category_unresolved`, below); a line that was 0 % and is taxed on that day becomes `S`
  and drops its reason.
- **Printed.** The per-line table, and the VAT summary: one row per (category, rate), with the
  reason's wording, its Natura code and its legal reference under every `E` row.
- **Not covered.** A reduced, non-zero rate always prints `S`. EN 16931 has its own code for that
  too, out of scope here.

## What this module deliberately does not do

- **A render cache.** The PDF store above already keeps the rendered file. The document is
  immutable once issued, so there is no correctness reason for a shorter-lived cache on top.

## In a backup {#in-a-backup}

The rendered invoice PDFs are left out of the backup: regenerable.

**`storage/documents/` is deliberately left out.** It holds rendered invoice, credit-note and debit-note PDFs, a
regenerable copy of the frozen rows: losing it costs a re-render, never data.

(That is `storage/documents/` on the backup's side too: the restore does not bring it back.)

## How long it keeps the records

An invoice, credit note or debit note outlives the order, the account and the order's own PII clock; once the tax period ends `reap:invoices` blanks the buyer block and keeps the numbered document. See [Invoices: the tax clock](../understand/data-retention-orders.md#invoices-the-tax-clock).

## Not a queue

`GET /orders/:id/invoice`, `/credit-notes/:creditNoteId` and `/debit-notes/:debitNoteId` render synchronously, on the request thread —
`src/modules/invoicing/services/render.ts` — and stream the bytes back. There is no queue, no
worker and no stored status: the frozen `Invoice`/`CreditNote` row is the system of record, and
each request just renders it again — see [invoicing](invoicing.md).

Heavy tasks (email, webhook deliveries, image digests, account exports) are pushed to [RabbitMQ](../understand/rabbitmq.md) so the HTTP response returns immediately. The one exception is the invoice PDF: it renders during the request (`get-order-invoice.ts`), not on a worker.

Neither document is ever re-rendered from live config: `invoicing`'s own `Invoice`/`CreditNote`
rows are the system of record, frozen once at issue, and every render reads the same row again —
see [invoicing](invoicing.md). An invoice download is a synchronous HTTP response, never a queued message: no mail carries a file.

## Its PDF files on disk

**Files on disk are plaintext, on purpose.** A stored invoice, credit-note or debit-note PDF
(`NODE_DOCUMENT_STORE_PATH`) and a built data export (`NODE_ACCOUNT_EXPORT_STORE_PATH`) sit
unencrypted on the host's disk, like the Mongo data files: at-rest protection is the host's (disk encryption), not this
code's. They are kept apart from what that would make worse: private (never under the public
directory), regenerable (the frozen rows in Mongo are the record, so they are not backed up), and
reaped after a retention window.

## Read next

- [`orders`](./orders.md) — the order this module reads, and the `paidAt`/`actions.invoice` proxy it keeps instead of a live dependency
- [`payments`](./payments.md) — the fake payment provider port this module's own `EInvoicingProvider` is shaped after
- [`addresses`](./addresses.md) — the `/account`-sharing precedent this module's `/orders`-sharing routes follow
- [Adding & Removing a Module](../build/module-lifecycle.md) — the deletability procedure
