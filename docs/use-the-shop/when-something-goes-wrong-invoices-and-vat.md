---
type: troubleshooting
audience: [staff, owner]
---

# VAT and invoices that need a person

**For the admin who sets the shop's VAT rates, and for anyone who sees a product the shop refuses to sell.** Each entry has the same three parts: what you see, what to do, whose job it is.

| Something odd happened                                    | Go to                                                                |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| Buyers are told a product cannot be sold right now        | [No VAT rate for a product](#no-vat-rate)                            |
| A VAT rate changes by law on a given day                  | [A rate changes](#rate-changes)                                      |
| A rate was typed wrongly                                  | [A wrong rate](#wrong-rate)                                          |
| A new shop has no rates at all                            | [A shop with no rates](#no-rates-at-all)                             |
| An e-invoice was rejected by the network                  | [An e-invoice was rejected](#einvoice-rejected)                      |
| A reissued invoice has an adjustment line                 | [A reissued invoice has an adjustment line](#invoice-reissue-review) |
| A credit note came out smaller than the refund            | [A credit note came out smaller](#credit-note-short)                 |
| Recording a payment is refused: no rate that day          | [The payment day has no VAT rate](#payment-day-no-rate)              |
| An invoice line needs a VAT category                      | [A line's VAT category is unknown](#tax-category-review)             |
| A VAT category fix was refused                            | [A VAT category fix was refused](#line-category-blocked)             |
| A stamp did not go through SdI                            | [A stamp was not paid through SdI](#stamp-outside-sdi)               |
| The quarterly stamps to pay                               | [The quarterly stamps to pay](#quarterly-stamps)                     |
| Digital sales to other EU countries paused or close to it | [Digital sales to other EU countries](#digital-cross-border)         |

## No VAT rate for a product {#no-vat-rate}

**What you see.** A **"Sales blocked: no VAT rate"** to-do for a tax class (for example `reduced`) in the
admin's to-do list. A buyer who puts a product of that class in the cart is told "this
product can't be sold right now, remove it to buy the rest"; a staff order for it is refused the same way,
naming the product. Nothing is charged and nothing is held: the sale simply does not start.

**What to do.**

1. Open the **VAT rates** screen (the to-do links to it).
2. Find the class named in the to-do. If it has no entry that has started, fill the form and press
   **Add rate**: the rate as a percentage (type `10` for 10 %) and a start day of **today**.
3. The to-do closes by itself. Ask the buyer to try again.

Any entry for that class closes the to-do, a later start day included. Until the entry starts the class
still has no rate in force, so the next refused sale opens the to-do again.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 55}}}%%
flowchart LR
    A["a buyer or staff<br/>places an order"] --> B{"VAT rate in force<br/>for every product's class?"}
    B -->|yes| C["order placed"]
    B -->|no| D["sale refused,<br/>to-do opens"]
    D --> E["you add a rate<br/>starting today"]
    E --> F["to-do closes,<br/>sales work again"]

    classDef auto fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef you fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef done fill:#ccfbf1,stroke:#0f766e,color:#111827;
    class A,B,D auto;
    class E you;
    class C,F done;
```

**Whose job.** Whoever holds the permission to add VAT rates: the admin.
→ [The tax-rules module](../modules/tax-rules.md#when-a-class-has-no-rate)

## A rate changes {#rate-changes}

**What you see.** A new law sets a different rate from a given day, and you want orders placed from that day to
use it while older orders and invoices keep the rate they were sold at.

**What to do.** On the **VAT rates** screen fill the form for the class, with the new rate as a percentage and the day
it starts, and press **Add rate**. Past entries are never edited, so the screen is also the history. A day before today is refused, except for a class's very first entry (see [The payment day has no VAT rate](#payment-day-no-rate)).

**Whose job.** The admin. The shop asks for a fresh sign-in before it saves a rate, because every future price is split by it.
→ [The tax-rules module](../modules/tax-rules.md#what-is-in-force-on-a-day)

## A wrong rate {#wrong-rate}

**What you see.** An entry has the wrong rate, and you cannot edit it: entries are never changed or removed.

**What to do.** Add a new entry for the **same class and the same start day** with the right rate. The newest
entry for a class and a day wins, and the list keeps both so you can see what happened.

::: warning A correction dated today also changes today
An entry that starts today and is corrected later today gives the corrected rate for the whole day, hours
that already passed included. Documents issued before the correction keep the old figure.
:::

**Whose job.** The admin.

## A shop with no rates at all {#no-rates-at-all}

**What you see.** The log of the setup step says "No starting VAT values for country XX", and every sale is refused
with the no-rate to-do for each class.

**What to do.** The shop only knows the starting rates of the countries it ships with. For another country, add the
rate of every class you use on the **VAT rates** screen, with a start day of today, before the first sale.

**Whose job.** The admin, once, when the shop is set up.
→ [Starting values](../modules/tax-rules.md#starting-values)

## An e-invoice was rejected {#einvoice-rejected}

**What you see.** A to-do "E-invoice rejected" for an order, and its **Tax documents** list on the order page reads "Rejected by the e-invoice network", with the network's words.

**What to do.** Read the words. If the network never issued it (a data problem: a wrong code, a missing address), fix the data, then press **Send again** on that document:
the same number and date go out again. If the buyer's side refused it, correct the billing address on the order instead; the invoice is cancelled and reissued. Then resolve the to-do.

**Whose job.** Whoever edits orders. → [The e-invoicing port](../modules/invoicing.md#the-e-invoicing-port)

## A reissued invoice has an adjustment line {#invoice-reissue-review}

**What you see.** A to-do "Reissued invoice to check". Correcting the buyer reissued an invoice after a credit note had already taken part of it, and the new one carries an
**adjustment line**: the money kept on a returned item, per VAT category and rate.

**What to do.** Have your accountant check the adjustment line. If it needs a credit, the order page has **Issue credit note**. Then resolve the to-do.

**Whose job.** Whoever issues credit notes. → [A reissue with an adjustment](../modules/invoicing.md#reissue-adjustment)

## A credit note came out smaller than the refund {#credit-note-short}

**What you see.** A to-do "Credit note smaller than the refund". A refund was bigger than what its invoice still stands for, so its credit note was capped or not written.

**What to do.** The to-do names the credit notes issued by hand. For each one: did the buyer also get its money another way, such as cash or a card dispute you lost? If not, press **Reverse** on it, on the order page, and follow the window; if it has no Reverse button, ask your accountant. If yes, or if you are not sure, ask whoever issued it, then your accountant. When no note can be reversed, or the whole payment is back, the app refuses another credit note (or credit record, on an order with only a sale record): ask your accountant how the rest is documented. Then resolve the to-do; it closes by itself when a later refund completes the payment exactly and nothing is left invoiced.

**Whose job.** Whoever issues credit notes.

## The payment day has no VAT rate {#payment-day-no-rate}

**What you see.** Recording a payment is refused with a message on **Date received**: no rate (or no exemption reason) was in force that day.

**What to do.** Add the earlier rate or reason on the **VAT rates** / **Country VAT rules** screen. A rate or reason may start before today when it is the first one for its class (or key); the start day must be on or
before the day the money arrived. Then record the payment again.

**Whose job.** The admin.

## A line's VAT category is unknown {#tax-category-review}

**What you see.** A to-do "Invoice line needs a VAT category". A product was taxed when it was ordered and was at 0 % by the day the money arrived, so the invoice kept the old rate and the line has no category.

**What to do.** Ask your accountant which category (and, if exempt, which legal reason) applies. On the order page press **Fix a line's VAT category**, pick the line and the category (and the reason, if you may see the list), and the invoice is cancelled and
reissued. Then resolve the to-do. The exempt category and its reasons are offered only to those who may read the VAT rules.
If the fix is refused because a credit note put money on that line's VAT rate, see [A VAT category fix was refused](#line-category-blocked).

**Whose job.** Whoever issues credit notes.

## A VAT category fix was refused {#line-category-blocked}

**What you see.** Fixing a line's VAT category is refused with a message that names what is in the way, and a to-do "A VAT category fix was refused" opens for the order. A credit note (a goodwill note, a refund with no goods) or an
earlier adjustment line put an amount with no product on the line's VAT rate. The fix would leave that amount at the old VAT, so nothing was changed.

**What to do.** The to-do lists what is in the way.

- **Every item is a credit note you can reverse:** if the whole payment was refunded since, reverse nothing and resolve this. Otherwise, on the order page, in this order: press **Reverse** on each credit note listed (a debit note cancels it: it appears in the same list under **Tax documents**), fix the line's category again, then press **Issue credit note** again for each note's full amount. Reversing is allowed after the goodwill VAT window closed; the order page says when it did.
- **Anything else is in the way** (a note paid back through a refund, a note for returned goods, an adjustment line): ask your accountant before you reverse anything, also where the order page offers **Reverse**. The repair is made outside the app, and the fix stays refused here even after it, because the app cannot record it.

Resolve the to-do when you are done.

**Whose job.** Whoever issues credit notes. → [Fix a line's VAT category](../modules/invoicing.md#line-category)

## A stamp was not paid through SdI {#stamp-outside-sdi}

**What you see.** A to-do "Stamp duty to settle outside SdI": an invoice, credit note, debit note or reissued invoice to a buyer abroad carries a stamp and did not go through SdI.

**What to do.** The document did not go through SdI: ask the shop's accountant how the stamp duty on this document is paid.
Record what you did in a note on the order, then resolve the to-do.

**Whose job.** Whoever issues credit notes. → [Stamp duty](../modules/invoicing.md#stamp-duty)

## Digital sales to other EU countries {#digital-cross-border}

**What you see.** Either a to-do "Digital sales close to the stop mark" (this year's count reached 90 % of the stop mark), or "Digital sales to other EU countries paused": buyers in other EU countries are refused digital goods until the year turns or the
stop mark is raised. A third to-do, "Digital sale: card country not verified", comes with a transfer or a provider that does not say where a card was issued.

**What to do.** Talk to your accountant before the mark. To change the stop mark, add a new invoicing setting entry (admin screen **Invoicing settings**). For an unverified sale, check the buyer's country yourself and note it on the order.

**Whose job.** The admin for the stop mark; whoever edits orders for an unverified sale. → [Cross-border digital sales](../modules/invoicing.md#digital)

## The quarterly stamps to pay {#quarterly-stamps}

**What you see.** The **Stamp duty** page under Sales → Stats shows, for each quarter of the year, the stamps of documents the e-invoice network accepted ("via SdI") and the stamps frozen on documents it has not accepted ("frozen, not sent").

**What to do.** What the stamp is, when it applies and that the shop pays it by F24 each quarter: [LEGAL TEXT NEEDED: the stamp-duty owner note, EN + IT. Who writes it: the shop's accountant. Lorem ipsum dolor sit amet, consectetur adipiscing elit.]
A document that did not go through SdI is its own entry: [A stamp was not paid through SdI](#stamp-outside-sdi).

**Whose job.** The admin, each quarter. → [Stamp duty](../modules/invoicing.md#stamp-duty)
