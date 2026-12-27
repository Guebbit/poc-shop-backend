---
type: concept
audience: [developer]
---

# Shop to-dos by situation

The to-do each payment, stock or delivery situation opens, and what closes it.

## The shop's to-dos {#the-shop-s-to-dos}

One review per situation, opened by the event that starts it and cleared by the event that ends it.
Each is a task of kind `review` with its own reason; the screen words it from the reason and its
figures. The dedup, the replay rules and the overdue sweep are the engine's: see
[System tasks](./tasks.md#system-tasks).

| Reason                            | Links                    | Figures                                                                     | Opens on                                                                                                                                                                                                                                        | Closes on                                                                                                                                                                                  | Due (`dueAt`)                                                              | Set                          | Told                      | `work` screen                  |
| --------------------------------- | ------------------------ | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- | ---------------------------- | ------------------------- | ------------------------------ |
| `account_review`                  | user                     | -                                                                           | `purchase_hold.review_flagged` (paid cancellations over the limit, no hold: see [the purchase hold](./orders-withdrawal-and-hold.md#the-purchase-hold))                                                                                         | `purchase_hold.review_cleared` (a hold placed or lifted); staff, whose close clears the flag                                                                                               | +72 h                                                                      | `PurchaseHoldManagement`     | moderator, admin          | `sales/held-accounts`          |
| `manual_refund_owed`              | refund, order            | `amount`, `currency`, `legal?`                                              | `payment.refund_owed_by_hand`                                                                                                                                                                                                                   | `payment.refunded`, `payment.refund_canceled`                                                                                                                                              | [the refund rule](#refund-due)                                             | `PaymentRefunding`           | moderator, admin          | `sales/payments?tab=attention` |
| `refund_refused`                  | refund, order            | `failureReason?`, `legal?`, `afterDispute?`                                 | `payment.refund_failed` with `final: true` (a `disputed` one only when no dispute is open); `payment.refund_owed_after_dispute` for a refund a dispute held back                                                                                | `payment.refunded`, `payment.refund_canceled`; replaced when a later dispute changes the figures                                                                                           | [the refund rule](#refund-due)                                             | `PaymentRefunding`           | moderator, admin          | `sales/payments?tab=attention` |
| `refund_reversed`                 | refund, order            | as `refund_refused`                                                         | `payment.refund_reversed` (a `disputed` one only when no dispute is open); `payment.refund_owed_after_dispute` for a bounced refund a dispute held back                                                                                         | as `refund_refused`                                                                                                                                                                        | [the refund rule](#refund-due)                                             | `PaymentRefunding`           | moderator, admin          | `sales/payments?tab=attention` |
| `amount_mismatch`                 | payment, order           | `fields`, `expected`, `received`                                            | `payment.amount_mismatch`                                                                                                                                                                                                                       | staff only, once they know why                                                                                                                                                             | + the attention window                                                     | `AuditDisplay`               | admin                     | `sales/payments`               |
| `refund_unrecorded`               | payment, order           | `refundRef`, `amount`, `currency`, `cause`                                  | `payment.refund_unrecorded`: a dashboard refund the import gave up on, or one in another currency                                                                                                                                               | staff only, after "Re-sync refunds" or once it is in their books                                                                                                                           | + the attention window                                                     | `PaymentRefunding`           | moderator, admin          | `sales/payments?tab=attention` |
| `return_refund_short`             | return, order            | `asked`, `opened`, `currency`, `cause`                                      | `payment.return_refund_short`: a return asked for money and the payment gave less, or nothing                                                                                                                                                   | `return.closed_by_hand`; else staff                                                                                                                                                        | + the attention window                                                     | `ReturnReceiving`            | manager, warehouse, admin | `returns/<returnId>`           |
| `dispute_needs_proof`             | dispute, payment, order  | `disputeKind`, `disputeReason`, `evidenceDueBy?`                            | `payment.dispute_opened` / `_updated` with `needs_response`                                                                                                                                                                                     | `under_review` (outcome `proof_sent`), a decision (`dispute_ended`); replaced by a new evidence date                                                                                       | the provider's `evidenceDueBy`, else the attention window                  | `PaymentRefunding`           | moderator, admin          | `sales/payments?tab=attention` |
| `dispute_awaiting_bank`           | dispute, payment         | -                                                                           | `payment.dispute_updated` with `under_review`                                                                                                                                                                                                   | a decision: `won`, `lost`, `accepted`, `closed` (outcome `dispute_ended`)                                                                                                                  | opening + 75 days (the card networks' usual outer limit), never "due soon" | `PaymentRefunding`           | moderator, admin          | `sales/payments?tab=attention` |
| `paid_without_hold`               | order                    | -                                                                           | `inventory.hold_orphaned` (the payment step only)                                                                                                                                                                                               | `order.canceled`, `shipment.shipped`                                                                                                                                                       | +4 h                                                                       | `InventoryManagement`        | warehouse, admin          | `orders/<orderId>`             |
| `tax_rate_missing`                | tax class                | -                                                                           | `order.tax_rate_missing`: a sale refused because a class has no VAT rate in force, one per class ([tax-rules](./tax-rules.md#when-a-class-has-no-rate))                                                                                         | `tax_rate.added` for the class                                                                                                                                                             | +4 h                                                                       | `TaxRuleManagement`          | admin                     | `tax-rules`                    |
| `consent_due`                     | fulfillment order, order | `legalDay`                                                                  | `fulfillment_order.delayed`, see [below](#delay-reminder)                                                                                                                                                                                       | `shipment.shipped`, `fulfillment_order.canceled`                                                                                                                                           | a day before `legalDay`                                                    | `OrderEditing`               | manager, moderator, admin | `orders/<orderId>`             |
| `credit_note_short`               | payment, order           | `asked`, `credited`, `uncovered`, `currency`, `overRefunded`, `byHandNotes` | `invoicing.credit_note_short`: a partial refund bigger than what its invoice still stands for, unless a double credit opened for it, or the refunds are exactly the whole payment ([a credit note by hand](./invoicing.md#credit-note-by-hand)) | the refund that makes the refunds exactly the whole payment, with nothing left invoiced; otherwise staff. Replaced by a later short refund with other figures                              | +5 days                                                                    | `CreditNoteIssuing`          | moderator, admin          | `orders/<orderId>`             |
| `credited_twice`                  | order                    | `currency`, `notes`, `units`, `uncovered?`                                  | `invoicing.credited_twice`: a refund's credit note may repeat one issued by hand ([when it opens](./invoicing.md#credited-twice))                                                                                                               | the refund that brings the refunds to the whole payment or past it, with nothing left invoiced; otherwise staff (a reversal does not close it). Replaced by a later one with other figures | +5 days                                                                    | `CreditNoteIssuing`          | moderator, admin          | `orders/<orderId>`             |
| `canceled_without_refund`         | order                    | -                                                                           | `order.canceled` by an operator with no refund while the invoice still stands                                                                                                                                                                   | staff only                                                                                                                                                                                 | +5 days                                                                    | `CreditNoteIssuing`          | moderator, admin          | `orders/<orderId>`             |
| `einvoice_rejected`               | order                    | `number`, `rejection`, `networkReason?`                                     | `invoicing.einvoice_rejected` ([the port](./invoicing.md#the-e-invoicing-port))                                                                                                                                                                 | staff only                                                                                                                                                                                 | +2 days                                                                    | `OrderEditing`               | manager, moderator, admin | `orders/<orderId>`             |
| `digital_cross_border_paused`     | year                     | `cause`                                                                     | `cart.digital_cross_border_paused` (in-process: a refused checkout commits nothing for an outbox row to join) ([cart-checkout](./cart-checkout.md#digital-sales-across-a-border))                                                               | staff only                                                                                                                                                                                 | +5 days                                                                    | `InvoicingSettingManagement` | admin                     | `invoicing/settings`           |
| `digital_cross_border_near_pause` | year                     | `count`, `stopMark`, `currency`                                             | `invoicing.digital_cross_border_near_pause`: this year's count reached 90 % of the stop mark ([invoicing](./invoicing.md#digital))                                                                                                              | staff only                                                                                                                                                                                 | +5 days                                                                    | `InvoicingSettingManagement` | admin                     | `invoicing/settings`           |
| `digital_country_unverified`      | order                    | -                                                                           | `payment.digital_country_unverified`: digital goods paid with no card country to check ([payments](./payments-settlement.md))                                                                                                                   | staff only                                                                                                                                                                                 | +5 days                                                                    | `OrderEditing`               | manager, moderator, admin | `orders/<orderId>`             |
| `invoice_reissue_review`          | order                    | `number`, `adjustments`, `currency`                                         | `invoicing.invoice_reissued_adjusted`: a correction reissued the invoice with an adjustment line ([invoicing](./invoicing.md#reissue-adjustment))                                                                                               | staff only; replaced by a later reissue                                                                                                                                                    | +5 days                                                                    | `CreditNoteIssuing`          | moderator, admin          | `orders/<orderId>`             |
| `tax_category_review`             | order                    | `paidOn`, `lines`                                                           | `order.line_category_unresolved`: a taxed line was at 0 % before the money arrived ([the fix](./invoicing.md#line-category), [orders](./orders.md))                                                                                             | staff only                                                                                                                                                                                 | +5 days                                                                    | `CreditNoteIssuing`          | moderator, admin          | `orders/<orderId>`             |
| `line_category_blocked`           | order, product           | `number`, `title`, `category`, `rate`, `currency`, `notes`, `adjustment?`   | `invoicing.line_category_blocked`: a [line-category fix](./invoicing.md#line-category) was refused, an amount with no product sits on the line's VAT row                                                                                        | staff only; replaced by a later refusal of the same line with other figures                                                                                                                | +5 days                                                                    | `CreditNoteIssuing`          | moderator, admin          | `orders/<orderId>`             |
| `stamp_outside_sdi`               | order                    | `number`, `documentKind`                                                    | `invoicing.stamp_outside_sdi`: a stamp on a document that did not go through SdI ([stamp duty](./invoicing.md#stamp-duty))                                                                                                                      | staff only                                                                                                                                                                                 | +5 days                                                                    | `CreditNoteIssuing`          | moderator, admin          | `orders/<orderId>`             |

### When a refund review is due {#refund-due}

A duty the shop owes by law is due a day before the
legal limit. So the three refund reviews are due on whichever comes first: the refund's stamped legal
date minus one day, or the payments window (`NODE_PAYMENT_ATTENTION_MINUTES`). With no legal limit the
window applies; a limit already past gives a past due date. A refund a dispute had held back is never
already past: once the day before has gone it is due at the limit or the window, whichever comes first,
and at the window when the limit has gone too. Both backends answer
`src/modules/shop-tasks/cases/refund-due.cases.yaml` the same.

**A refund the bank sends back.** A settled refund can come back weeks later (a closed card), and
the shop owes the money again. `payment.refund_reversed` opens the review `refund_reversed`: agree a
way with the buyer, pay, then mark the refund returned (which closes it). It is mailed on opening and
gets a due-soon reminder like any other review with time left. It is due by [the refund rule](#refund-due),
never counted from the refund's creation date; when that is already past, the opened and overdue mails
both go. All three refund reviews carry the rule and the legal day (`legal`) as figures when the law
sets one.

**A refund the shop did not record.** A refund made in the provider's dashboard is imported by the
refund event. When the import loses its race on every attempt, or the refund is in another currency
than the payment (never converted), `payment.refund_unrecorded` opens the review `refund_unrecorded` on the
payment: "Re-sync refunds" on the payment runs the import again, and for another currency staff
record the refund themselves. Nothing closes it by event: a re-sync that works raises none, so staff
close it. Its figures are the refund's provider id, amount and currency, and the one open review
for a payment keeps the first it was opened with. A refund the import cannot record (another currency)
is announced again on every webhook or re-sync of that payment, so a closed review comes back while the
books still lack it.
See [Refunds made outside the app](./payments-refunds.md#refunds-made-outside-the-app).

**A return the payment could not pay in full.** Part of the payment can already be gone another way
(a goodwill refund, a refund made in the provider's dashboard, a lost chargeback). When a return asks
for money and `openReturnRefund` opens less than asked, or nothing, it writes
`payment.return_refund_short` in the return's own transaction, and `shop-tasks` opens the review
`return_refund_short` **linked to the return** (link type `return`, so two returns on one order are two
reviews), with what was `asked`, what was `opened` and the `currency`. The return keeps what it owes.
Staff check whether the earlier money was for this return and pay any rest outside the app. The
`cause` says why: `used_up` (the payment had less left), `no_payment` (no succeeded payment stands
behind the order) or `chargeback_lost` (the buyer's bank already gave the money back).

- **Opened less than asked:** the record is sent and the return closes when it settles, as always.
  The review stays until staff close it, or until they press **Close return** on it.
- **Opened nothing:** a receipt, or the goods arriving after a proof of sending, leaves the return
  `received`: no "refunded" mail, no `return.closed`. **Close return** (`return.closed_by_hand`,
  internal) clears the review. A canceled remainder is born closed, so there is no return to close
  by hand: staff close that review themselves.
  Which staff hear it is the set that holds `receive:Return`, the key the hand close needs.
  See [Closing a return by hand](./returns-statuses-and-cancellation.md#closing-a-return-by-hand).

**A dispute ended and refunds waited on it.** A refund the bank's dispute refused (`disputed`) waits
while any dispute is open. When the last one ends, `payments` writes one
`payment.refund_owed_after_dispute` per refund still owed, in the transaction that records the end, and
`shop-tasks` opens the refund review from each (the key is the refund, so two refunds are two reviews and a
redelivery opens none twice). The figure `afterDispute` carries how it ended, so the screen can lead with it
and staff do not pay twice: **the bank kept the money** (`bankKept`: the buyer already has it) or **the
shop kept it** (void the refund, then refund the buyer by card; a refund the bank took back after it
settled is never voided). **The bank kept the money** means ANY dispute on the payment kept some, not only
the one that just ended. `otherCurrency` says the bank kept money in another currency than the payment's,
so staff check the amount in the provider's dashboard. The review is due by the refund rule, never already
past. Nothing is raised when another dispute is still open, when no refund was refused as `disputed`, or
when the refund settled or was voided meanwhile. The rules (which refunds, how it ended, the other
currency) are `payments`'; this module only records them. See
[Disputes](./payments-disputes-and-adapters.md#disputes).

**A won dispute after the refund was marked returned.** When the bank kept the money, staff mark the
refund returned without paying (the buyer already has it). If that dispute is later **won**, the bank takes
the money back from the buyer, so the refund is owed again. `payments` remembers on the refund which dispute
it was marked returned against, and on the flip to `won` writes one more `payment.refund_owed_after_dispute`
(`markedReturned`) for exactly those refunds. It opens the review `refund_reversed`: pay the buyer outside the
app, then close it. The refund is already settled, so nothing closes it by event, and there is no legal
clock to name.

**A later dispute changes the outcome.** The review a refund already has may say the opposite of the
truth by now: the buyer has the money, after a late win, or refund by card, after a second dispute was
lost. Every `payment.refund_owed_after_dispute` for a refund that is still refused (not the
`markedReturned` ones) is opened with the tasks engine's `replaceOpen`. If the figures differ, the open
review is closed as `cleared` with outcome `replaced` and the new one opens, in one transaction after the
redelivery check. If they are the same, the open review is only touched, so staff keep it and its
assignee. A redelivered event changes nothing, so the replacement stays open. A lost dispute flipped to
won also sets `followsFlip`. Nothing is raised when no refund is owed.

**A dispute is two reviews.** `dispute_needs_proof` is the proof the shop owes; a new evidence date
from the provider replaces it (outcome `replaced`). When the proof is sent (`under_review`) it closes
with outcome `proof_sent` and one `dispute_awaiting_bank` opens, a wait with nothing to do unless the
bank runs late. Opening it is the bell's alone (no mail), it gets no due-soon reminder, and past its 75
days the normal overdue notice goes out. A decision closes whichever is open with outcome
`dispute_ended`: the status, and both currencies when the bank kept money in another one than the
payment's. Both are linked to the dispute (link type `dispute`, the provider's id), not the payment, so
two disputes on one payment keep a review each and the first to end clears only its own. A redelivered
event opens nothing twice, and a dispute decided straight from `needs_response` never opens the waiting
one.

The reasons with their figures, the outcomes `proof_sent` and `dispute_ended`, the link types (`order`,
`payment`, `refund`, `dispute`, `fulfillment_order`, `return`, `tax_class`, `year`, `product`) and the categories
(`order`, `cancellation`, `return`, `payment`) are appended to `tasks`' contract by
`openapi.tasks.yaml`. Admin alone closes an `amount_mismatch` and an accepted `consent_due`: the
other roles read the alert and open the screen, but only `TaskManagement` works a task. The route set
says who is told and who may see the task; to be **assigned** one a person needs it _and_
`update:Task`.

### The delay reminder (`consent_due`, 16 CFR 435.2) {#delay-reminder}

The shop never asks the buyer
and never cancels; the review is the reminder that a person must, and by when. It is due a day before
the legal date, which it names (`legalDay`, on the shop's calendar). `delivery` keeps `promisedAt` on
the fulfillment order, the date the buyer holds now: it starts as `agreedAt`, a later date from a
notice replaces it, a "no date yet" notice removes it.

| Before this notice                    | Opens when                             | Legal date        |
| ------------------------------------- | -------------------------------------- | ----------------- |
| the buyer holds the date they ordered | no new date, or past `agreedAt` + 30 d | `agreedAt` + 30 d |
| the buyer holds a later date          | no new date, or past that date         | that date         |
| the buyer was told "no date yet"      | never: the earlier review stands       |                   |

A repeated delay while the review is still open opens nothing new and keeps its earlier due date
([dedup](./tasks.md)).

The rule binds a shop in the United States or one of its territories (`FTC_JURISDICTIONS`: `US`,
`PR`, `GU`, `VI`, `AS`, `MP`, 16 CFR 435) for **every** destination, including a delay with no ship-to
country. A shop elsewhere owes it only to a buyer shipped to one of those places. The shop's country
is `NODE_LEGAL_COUNTRY`; there is no list to configure.

## Read next

- [shop-tasks](./shop-tasks.md) — the module's own page
