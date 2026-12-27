---
type: troubleshooting
audience: [staff, owner]
---

# Refunds that need a person

**For staff when a refund or a card dispute does not go the usual way.** Each entry has the same three parts: what you see, what to do, whose job it is.

| Something odd happened                                              | Go to                                                                                                  |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| A refund is owed and the money must be paid back by hand            | [A refund owed by hand](#refund-owed-by-hand)                                                          |
| A refund may have credited what a note by hand already did          | [Possible double credit](#credited-twice)                                                              |
| A refund went out but its credit note is smaller                    | [A refund only partly on a credit note](#refund-partly-credited)                                       |
| A credit note is owed and no refund will follow                     | [Issue a credit note yourself](#issue-credit-note)                                                     |
| A warning says the goodwill-VAT window has passed                   | [A late goodwill refund](#late-goodwill)                                                               |
| I already paid the buyer back myself (cash, transfer)               | [Paid the buyer back already](#paid-outside)                                                           |
| The provider emailed a dispute the order does not show              | [A card dispute](#card-dispute)                                                                        |
| The card refused to take a refund back                              | [A card refund the card refused](#card-refund-refused)                                                 |
| The bank sent a refund back after the shop had marked it paid       | [A refund the bank sent back](#refund-bounced)                                                         |
| A buyer asked their bank to take a card payment back (a dispute)    | [A card dispute](#card-dispute)                                                                        |
| The buyer was asked how they want their money and has not answered  | [The buyer does not answer](#buyer-silent)                                                             |
| A refund was also made in the provider's own dashboard              | [Refunded in the dashboard as well](#refund-covered-elsewhere)                                         |
| A card was charged in the provider's dashboard, and needs refunding | [A card charged in the dashboard](./when-something-goes-wrong-orders-and-delivery.md#dashboard-charge) |
| Two refunds were opened by mistake                                  | [Two refunds by mistake](#two-refunds)                                                                 |
| An order was canceled but no refund opened                          | [A canceled order with no refund](#no-refund-opened)                                                   |
| The provider took money for a payment the shop has no record of     | [Money for an unknown payment](#unknown-payment)                                                       |
| A card payment has waited at the provider for over an hour          | [A payment stuck in flight](#payment-stuck-in-flight)                                                  |
| A payment shows as refunded more than the buyer paid                | [A payment refunded more than paid](#refunded-more-than-paid)                                          |

## A refund owed by hand {#refund-owed-by-hand}

**What you see.** A cancelled or returned order was paid in cash or by bank transfer. The order's
payment shows a refund that is still **open**, and the order is listed on the payment
"needs attention" list. The shop cannot send money out of your bank, so it waits for you.

**What to do.**

1. Pay the money back from the bank (or the till), for the amount shown.
2. Only then press **Mark returned** on that refund.

Pressing it is what closes the refund: the buyer gets the "your money is back" email and the credit
note is issued. Nothing is sent before you press it.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 55}}}%%
flowchart LR
    A["order canceled<br/>or goods returned"] --> B["refund opens<br/><i>and waits</i>"]
    B --> C["you pay the money back<br/><i>bank or till</i>"]
    C --> D["you press<br/>Mark returned"]
    D --> E["buyer emailed,<br/>credit note issued"]

    classDef auto fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef you fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef done fill:#ccfbf1,stroke:#0f766e,color:#111827;
    class A,B auto;
    class C,D you;
    class E done;
```

::: warning Never press Mark returned before the money has left
The button only records that you paid. If the bank transfer then fails, the shop and the buyer both
believe they were paid back and nobody is left to notice.
:::

**Whose job.** Whoever holds the refund permission: the [moderator](./moderator.md) or the admin.
A card payment is different: the shop refunds the card itself, and has no hand step, unless you
already paid the buyer yourself (next section).
→ [Payments](../modules/payments.md)

## Paid the buyer back already {#paid-outside}

**What you see.** A buyer paid by card, you gave the money back at the counter or by bank transfer,
and the shop would still send the same money to the card. That would pay the buyer twice.

**What to do.** On the order page, in the refund block, switch on **Already paid outside the app**,
pick how it went back (cash, bank transfer, other), add a reference if you have one, and press
**Refund only**. The refund is recorded as paid at once: nothing is sent to the card, the credit
note is issued, the buyer gets the "your money is back" email, and there is no **Mark returned** step.
For a returned parcel, tick the same choice when you receive it.

::: warning It is your word
The shop does not check that the money left. Switch it on only once it has. A refund goes back by
the buyer's own means of payment unless they agreed to another one (EU Directive 2011/83, Art. 13).
:::

To cancel an order and give cash, refund with the switch first, then cancel: the cancel then finds
nothing left to refund. **Cancel and refund** still goes to the card.

If a refund was also made in the provider's dashboard on top, the order appears on **Needs attention**
as **Refunded more than was paid**. The money really moved, so nothing is held and the row does not
clear by itself: check the books.

## A refund only partly on a credit note {#refund-partly-credited}

**What you see.** A to-do "Credit note smaller than the refund". The refund went out in full, but its credit note stops short: the invoice had less left than the refund (an earlier credit note, a deduction).

**What to do.** The money is not the problem. The to-do names the credit notes issued by hand. For each one: did the buyer also get its money another way, such as cash or a card dispute you lost? If not, press **Reverse** on it, on the order page, and follow the window; if it has no Reverse button, ask your accountant. If yes, or if you are not sure, ask whoever issued it, then your accountant. When no note can be reversed, or the whole payment is back, the app refuses another credit note (or credit record, on an order with only a sale record): ask your accountant how the rest is documented. Then resolve the to-do; it closes by itself when a later refund completes the payment exactly and nothing is left invoiced.

## Possible double credit {#credited-twice}

**What you see.** A to-do "Possible double credit". A refund wrote its own credit note (or credit record, on an order with only a sale record), and a note issued by hand may already cover the same money or goods. The to-do lists the notes and, for goods, how many units of each product were credited and how many came back or were cancelled before shipping.

**What to do.** For each note issued by hand: did the buyer also get its money another way, such as cash or a card dispute you lost? If not, press **Reverse** on it, on the order page, and follow the window; if it has no Reverse button, ask your accountant. If yes, or if you are not sure, ask whoever issued it, then your accountant. If every note is right, reverse nothing. Resolve the to-do when you have finished: a reversal does not close it. It closes by itself only once the whole payment is back and nothing is left invoiced.

A note you issued by hand for money the bank took (a lost chargeback) still opens this, since money the bank took is no refund. If the note is right, resolve the to-do.

**Whose job.** Whoever issues credit notes. → [A note by hand, then a refund's note](../modules/invoicing.md#credited-twice)

## Issue a credit note yourself {#issue-credit-note}

**What you see.** A credit note is owed and **no refund will follow**: goods came back after the bank already repaid the buyer, an order was cancelled without a refund and your accountant wants a note, or you give a goodwill amount with no refund (also again, after reversing its note).

**What to do.** On the order page, under **Tax documents**, press **Issue credit note**. Pick **Returned goods** and give the quantity of each line, or **Goodwill amount** and the amount (VAT included), then a reason, and send. No money moves here.
The window lists the credit notes already issued on this order, with their products, and how many of each product are already credited. It leaves out a note reversed since, and the note a correction of the invoice issued to cancel it. Read it first: a colleague may have issued the note. If a note appeared since you opened the window, nothing is sent: check it, then press again if yours is still needed.
If you still have to refund, stop: refund or receive the return, and the credit note is issued by itself. Use this only when no refund will follow.
After a lost chargeback that left nothing to refund, receiving the return opens no refund: the bank already repaid the buyer, so a credit note by hand is right there. A note over what the invoice has left is refused. The shop asks for a fresh sign-in first.

**Reverse a note you issued by hand.** Press **Reverse** on its row under **Tax documents**. A numbered debit note
mirrors the credit note and appears in the same list, and the invoice has again what the note took off it; a note is reversed once. The button is there for:

- **A goodwill note**: one you issued by mistake, or one that blocks a [VAT category fix](./when-something-goes-wrong-invoices-and-vat.md#line-category-blocked).
- **Goods credited twice**: your note for returned goods, when a refund credited the same goods too and more were credited than the returns show. The window says, for each product, how many were credited and how many came back or were cancelled before shipping, and lists the notes. **If another one really came back, stop.**

There is no Reverse button on a note a refund wrote, and none once the refunds returned the whole payment: nothing is left to correct.

The window also says what to issue again by hand, as **Returned goods** or as **Goodwill amount**. The whole note is reversed, so issue that afterwards: the order page keeps it above **Issue credit note** until you press **Done** or, when it asks for one thing only, until you issue a note. Note it down before you leave or reload the page. If you also gave a separate goodwill on purpose, add its amount.

Ask your accountant **before** you reverse when the window says so: part of a refund's note sits on another VAT rate (reversing does not move it); the sale has more than one VAT rate (the total will be right, the VAT may not); you lost a card dispute on the order; or other notes issued by hand still stand on it.

Reversing is allowed after the goodwill VAT window closed; the dialog warns, as the credit note's own does.

**Whose job.** Whoever issues credit notes. → [A credit note by hand](../modules/invoicing.md#credit-note-by-hand), [Reversing a credit note](../modules/invoicing.md#reversing-a-credit-note)

## A late goodwill refund {#late-goodwill}

**What you see.** A yellow warning above the refund on the order page or the payment drawer: the goodwill-VAT window of this payment has passed.

**What to do.** The refund is still allowed; the warning only says the VAT may no longer come back with it. [LEGAL TEXT NEEDED: the late-goodwill refund rule and what staff do about it, EN. Who writes it: the shop's lawyer. Lorem ipsum dolor sit amet, consectetur adipiscing elit.]
A refund paid outside the shop misses the shop's records and stats.

**Whose job.** Whoever refunds. → [The goodwill window](../modules/tax-rules.md#goodwill-window)

## A card refund the card refused {#card-refund-refused}

**What you see.** You refunded a card payment (or cancelled an order, or received a return), and
the refund sits **open**. On the payment, the refund reads **Failed** with a reason. If the reason
is one of the clear ones (the bank declined it, the card expired or was reported lost or stolen, or
the shop's own provider balance was too low), the payment's **Mark returned** button is offered and
the order is on the **Needs attention** list at once. The shop does not keep sending a refund the bank
has refused for good.

**What to do.**

1. Agree with the buyer how to pay them back, for example a bank transfer to an account in their
   name. The shop does not store bank details: keep them in your mailbox and your bank, under your
   usual retention.
2. Pay the money back from your bank, for the amount shown.
3. Only then press **Mark returned** on that refund.

Pressing it closes the refund: the credit note is issued, a waiting return closes, and the buyer is
told their money is back.

If the refund pays a return or a withdrawal, the "needs attention" list also shows **how many days are
left** to pay it back. The law (EU Consumer Rights Directive, Art. 13) gives you 14 days from the
day you were told of the withdrawal (the goods arriving later never moves that date); after that
the row says how late it is. A to-do about that refund is due after the payments window (an hour unless
your shop changed it), or a day before the legal date if that comes first. The row also says which rule the date follows: **withdrawal**, or
**faulty item**, which is due as soon as the goods or the buyer's proof of sending came. Any other refund shows only its age.

If the reason reads **provider unavailable** or **no usable reason**, there is no Mark returned
button on purpose. The refund may have gone through, and the shop keeps asking the provider under
the same key until it has an answer. If it stays open for an hour, it shows up on the "needs
attention" list: check the provider's own dashboard (or its support) to see whether the money left.
If the provider is gone for good, that is a technician's job in the database, not a button.

If the payment's provider was removed from the shop, the reason reads **The payment provider is no
longer installed**: nothing was asked, so pay the buyer back yourself and press **Mark returned**.

::: warning Never press Mark returned before the money has left
The button only records that you paid. If the bank transfer then fails, the shop and the buyer both
believe they were paid back and nobody is left to notice.
:::

**Whose job.** Whoever holds the refund permission: the [moderator](./moderator.md) or the admin.
→ [Payments](../modules/payments.md#when-a-card-refund-cannot-go-back)

## A refund the bank sent back {#refund-bounced}

**What you see.** A refund read **succeeded** (the buyer was told, the credit note was issued), and
days later the order is on the **Needs attention** list as **Sent back by the bank: return the money another way**. On the
payment the refund reads **Failed** again, with a "Reversed on" date. The buyer was emailed
automatically: their bank returned the money, we still owe it, and they are asked how they would
like to receive it.

**What to do.**

1. Wait for the buyer's answer by email, and agree a method with them, for example a bank transfer
   to an account in their name. The shop does not store bank details: keep them in your mailbox and
   your bank, under your usual retention.
2. Pay the money back from your bank, for the amount shown.
3. Only then press **Mark returned** on that refund.

The credit note stays as it was: the sale was reduced, and a returned payout is money you owe, not
a new sale. The legal clock (EU Consumer Rights Directive, Art. 13) is 14 days; the list shows how
many are left when the refund paid a return or a withdrawal.

::: warning Never pick a method for the buyer
EU law lets you change the way the money goes back only when the buyer expressly agrees. Mark the
refund returned after you paid them, never before.
:::

**Whose job.** Whoever holds the refund permission: the [moderator](./moderator.md) or the admin.
→ [Payments](../modules/payments.md#when-the-bank-sends-a-refund-back)

## A card dispute {#card-dispute}

**What you see.** The order is on the **Needs attention** list as **Dispute to answer in the provider's dashboard**, with a
deadline. On the order's payment a banner shows the dispute: its kind (a question from the bank, or
a **chargeback**, where the bank has already taken the money back), the reason the buyer gave, the
amount and the day your evidence is due. The **Refund** button is off while a chargeback is open.
If you had already refunded part of the payment, the row says how much: that refund is evidence.

**What to do.**

1. Open the dispute in your payment provider's dashboard (the banner links to it) before the deadline.
2. Send the evidence there: proof of delivery, the tracking page, the order and the emails, and any
   refund you already made.
3. Wait for the bank. The banner updates by itself when the provider reports a decision. Your to-do
   changes with it: if the provider moves the date for your evidence, a new to-do with the new date
   replaces the old one; once the provider says the evidence is under review, the "Dispute: evidence
   needed" to-do closes and a quiet "Dispute: waiting for the bank" one takes its place, closed when
   the bank decides.

If the shop **wins**, the money comes back to you and the refund button returns. If it **loses**, the
bank keeps the money: what you can still refund is reduced by that amount. If the goods came back,
the credit note follows as usual.

A refund that was refused because of the dispute stays untouched while any dispute is open. Once none
is, you have two buttons on it (**Mark returned** and **Cancel refund**), and the dispute's outcome tells you which:

- **Lost:** the bank paid the buyer. If the buyer has it all, press **Mark returned**. If the bank
  took less than the refund, pay the small rest outside the app first, then press it.
- **Won:** the shop kept the money. Press **Cancel refund**, then refund by card.

**Several disputes, or a late win.** The to-do reads every dispute on the payment: if the bank kept
money in any of them, it says the buyer already has it, even when the last dispute ended won. The app
cannot tell which dispute held the refund, so check each one in the provider's dashboard before you
press anything. Whenever a later dispute changes the outcome while the refund is still refused (a lost
one is won, or another one is lost), the to-do is replaced by a new one that says the new outcome; the
replaced to-do is closed as **replaced**, and one that would say the same stays as it is. After a late
win it says "first lost, then won": cancel the refund and refund by card. If you had already pressed
**Mark returned**, the buyer is owed again and a new to-do says so.
One case stays yours to judge: two lost disputes, where the refund may be tied to the wrong one. The
dashboard has the amounts; the app computes none.

The same holds when the refusal came with no dispute on file: the to-do says so; check the dispute in
the provider's dashboard first, then choose as above. A refund the bank sent back after it had
settled can only be marked returned, never voided.

**The provider emailed a dispute, but the order does not show it.** The shop hears of a dispute only
from the provider's event, and the shop never reads disputes back by itself. In the provider's
dashboard, **Resend** the `charge.dispute.*` event (Stripe keeps it 15 days in the dashboard, 30 from
the command line, counted from each event, not from the dispute's start). Past that window, refund
in the dashboard, press **Re-sync refunds** on the payment, and close the to-do. A dispute is never
typed in by hand: closing one would unlock **Mark returned** and **Cancel refund** by mistake.

A dispute in **another currency** than the payment is shown like any other, but the shop does not
subtract it from what you can refund. When it ends lost, its to-do closes naming both currencies:
look at the amount in the provider's dashboard before any refund or return.

::: warning Do not refund a payment under a chargeback
The bank already took the money back. A refund on top pays the buyer twice, and the shop cannot get
the second payment back. The shop refuses it for you; the dashboard may too.
:::

::: tip The shop does not hold the goods by itself
If the parcel has not left yet, use the usual **hold** on the shipment ("high risk") and decide.
:::

**Whose job.** Whoever holds the refund permission: the [moderator](./moderator.md) or the admin.
A lost chargeback with no goods returned is a non-payment, not a credit note; ask your accountant
how your country books it (in Italy: DPR 633/72 art. 26 allows a credit-note adjustment only inside
insolvency).
→ [Payments](../modules/payments.md#disputes)

## The buyer does not answer {#buyer-silent}

**What you see.** A refund the card could not take back (refused for good, or sent back by the
bank) is open, and the buyer was emailed asking how they would like the money. Days pass with no
reply. The order stays on the **Needs attention** list.

**What to do.**

1. Write to the buyer again around day 7, from your own mailbox.
2. Note each try on the order or in the task, so the next person sees it.
3. Keep the refund open. If the refund pays a return or a withdrawal, the list shows how many days
   are left of the 14 the law gives you.

::: warning Never mark it returned, or pick a method, for the buyer
EU law lets you change the way the money goes back only when the buyer expressly agrees. Press
**Mark returned** after you have actually paid them, never to make the row disappear.
:::

**Whose job.** The [moderator](./moderator.md) or the admin.
→ [Payments](../modules/payments.md#telling-the-buyer)

## Refunded in the dashboard as well {#refund-covered-elsewhere}

**What you see.** Somebody refunded the buyer straight from the card provider's dashboard. The shop
notices by itself: the refund appears on the payment as **Refunded in the provider's dashboard**,
with the credit note and the buyer's email like any other refund. Nothing to do for that one.

If it does not appear, and you get a to-do **Refund made at the provider, not recorded**, the shop
could not record it: two refunds were being written at the same moment and it gave up. Open the
payment and press **Re-sync refunds**. The shop reads the provider's refunds again and records the
missing one; pressing it twice records nothing twice. Then close the to-do. A refund in **another
currency** than the payment is never converted: **Re-sync refunds** will not record it. Record it
outside the app (your accountant), then close the to-do. A later re-sync or refund on that payment reminds you again, because the shop's books still lack it.

If the shop also held its own refund for the same money, the payment may now be refunded for more
than was paid. The shop records the dashboard refund anyway (the money really left), keeps its own
refund **unsent**, and puts the order on the **Needs attention** list as **A refund made elsewhere left
no room**, with by how much. On the payment, the shop's refund reads **open**, and the payment's
**Cancel refund** button is offered.

**What to do.**

1. Open the provider's dashboard and confirm the money really went back to the buyer.
2. Press **Cancel refund** on the shop's own refund and write who refunded it, and where, in the
   note. (If you paid the buyer a third way instead, press **Mark returned**.)

Cancelling is a void inside the shop only. Nothing is sent to the provider, no credit note is issued
and the buyer is not emailed: the money never moved from here. The amount becomes refundable again.
If the refund still reads **provider unavailable** or **no usable reason** and it fits, there is no
Cancel button on purpose: the shop may still be sending it, so wait for its answer first.

::: warning Never cancel a refund the shop already paid
A refund that reads **succeeded** cannot be cancelled: the money left, and voiding it would make
the books lie. If it was paid twice, the buyer holds the extra money: ask them for it.
:::

**Whose job.** Whoever holds the refund permission: the [moderator](./moderator.md) or the admin.
→ [Payments](../modules/payments.md#cancelling-a-refund)

## Two refunds by mistake {#two-refunds}

**What you see.** Two partial refunds were opened for the same goods (the Refund button stays
available on purpose, so a double click can do it). The payment shows both.

**What to do.**

1. Open the payment's **Refunds** tab and read both refunds first.
2. A duplicate that is still **open** (waiting, or refused for a clear reason): press **Cancel
   refund** on it, with a note.
3. A duplicate that already shows **succeeded** is the buyer's money now. Write to them and ask for
   it back.

::: warning Never refund a negative amount to fix a duplicate
There is no such thing as a refund backwards. Cancel the open one, or ask the buyer.
:::

**Whose job.** The [moderator](./moderator.md) or the admin.
→ [Payments](../modules/payments.md#cancelling-a-refund)

## A canceled order with no refund {#no-refund-opened}

**What you see.** A paid order was canceled, but its payment shows no refund. You were alerted
twice before this: the **Outbox events dead** alert reached the operator, and the dead-events bell
reached the administrators (a moderator gets neither). The message that opens the refund failed every
retry.

**What to do.** Press **Refund** on the payment for the amount the buyer paid. If a developer
revives the dead event instead, the refund opens by itself. Either way, the shop checks the amount
still left to refund, so doing both never pays the buyer twice.

**Whose job.** The [moderator](./moderator.md) or the admin; the dead event itself is a technician's.
→ [Payments](../modules/payments.md#when-a-card-refund-cannot-go-back)

## Money for a payment the shop does not know {#unknown-payment}

**What you see.** The operator gets the alert **PaymentSucceededForUnknownPayment**. The card
provider says it took money, but the shop has no payment, and so no order, for it. It happens when a
buyer finishes paying after the shop already cleaned up their unfinished payment, or when someone
took a payment in the provider's own dashboard. The shop cannot tell whose money it is, so it does
nothing by itself.

**What to do.**

1. Ask the technician for the log line "Provider reports money for an intent this application does
   not know". It holds the provider's reference, the amount and the currency.
2. Open that payment in the provider's own dashboard and refund it there.
3. Change nothing in the shop: there is no payment or order to repair.

Charged on purpose for a shop order? See [A card charged in the dashboard](./when-something-goes-wrong-orders-and-delivery.md#dashboard-charge) instead.

**Whose job.** The admin, with the technician for the log line.
→ [Money for a payment we do not know](../modules/payments-settlement.md#money-for-an-unknown-payment)

## A payment stuck in flight {#payment-stuck-in-flight}

**What you see.** The operator gets the alert **PaymentsStuckInFlight**: a card payment has waited
at the provider for over an hour and the shop's own check cannot finish it. The order behind it is
usually already cancelled. No money is lost: a payment that does settle later is still recorded.

**What to do.**

1. Ask the technician which payments the alert counts, and open their orders.
2. An order that is still live is not yours to close: ask the technician why the provider is not
   answering.
3. For a cancelled order, cancel the payment in the provider's dashboard **first**, so no money can
   land on it afterwards.
4. Then ask the technician to mark the shop's payment cancelled. The shop's check skips it from then
   on, and money that lands anyway is still recorded and refunded.

**Whose job.** The admin cancels at the provider; marking the payment is a technician's.
→ [When a payment stays waiting at the provider](../modules/payments-settlement.md#when-a-payment-stays-waiting)

## A payment refunded more than paid {#refunded-more-than-paid}

**What you see.** On the Payments page, in **Needs attention**, a row of the kind **Refunded more than
paid** ("over refunded"). It names the payment and says by how much the refunds add up to more than
the buyer paid. This happens when a refund made in the provider's dashboard lands on top of one the
shop recorded as paid outside, or the other way round. The money has really left, so the shop holds
nothing back: it tells you so you can look at it. The kind picker above the list shows how many rows
each kind has.

**What to do.**

1. Open the payment and its refunds, and open the provider's dashboard. Find which refund is the extra
   one and whether the buyer was paid twice.
2. If the buyer holds extra money, ask them for it, or write it off if you decide to.
3. When you know why the numbers differ, press **Mark reconciled** on the row and write the reason
   (who refunded it, and where). The row leaves the list, and the reason is kept in the audit log with your name.

Marking it moves no money and sends nobody an email. If another refund later makes the excess bigger,
the row comes back, because the part you looked at is only the part you reconciled.

::: warning It is your word
The shop does not check the provider. Press **Mark reconciled** only once you have looked.
:::

**Whose job.** Whoever holds the reconcile permission (`PaymentReconciling`): the [moderator](./moderator.md) or the admin.
→ [Reconciling an over-refund](../modules/payments-staff-and-retention.md#reconciling)

## Still stuck

- [When something goes wrong](./when-something-goes-wrong.md): the other groups, and the server crash case.
- [The shop manager](./manager.md) · [The support desk](./support.md) · [The moderator](./moderator.md): who owns each job.
