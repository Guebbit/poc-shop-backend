---
type: troubleshooting
audience: [staff, owner]
---

# VAT and invoices that need a person

**For the admin who sets the shop's VAT rates, and for anyone who sees a product the shop refuses to sell.** Each entry has the same three parts: what you see, what to do, whose job it is.

| Something odd happened                             | Go to                                     |
| -------------------------------------------------- | ----------------------------------------- |
| Buyers are told a product cannot be sold right now | [No VAT rate for a product](#no-vat-rate) |
| A VAT rate changes by law on a given day           | [A rate changes](#rate-changes)           |
| A rate was typed wrongly                           | [A wrong rate](#wrong-rate)               |
| A new shop has no rates at all                     | [A shop with no rates](#no-rates-at-all)  |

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
it starts, and press **Add rate**. Past entries are never edited, so the screen is also the history. A day before today is refused.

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
