---
type: concept
audience: [developer]
---

# tax-rules

Dated, add-only VAT rates and VAT country rules (exemption reasons, allowed categories, the stamp rule).

::: tip At a glance
**Owns** — the shop's VAT rates per tax class, its exemption reasons and its country settings (allowed categories, stamp rule), each a dated, add-only entry, and the two reads that say what is in force on a day.
**Depends on** — `shop` (the time zone a start day is read in, and the VAT country the starting values follow).
**Breaks if you change** — `rateFor(taxClass, at)`: every order line freezes its rate from it, and a class with no answer refuses the sale.
:::

## Its neighbourhood

<!-- module-graph:tax-rules:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    tax_rules["tax-rules<br/><i>this module</i>"]
    cart["cart"]
    invoicing["invoicing"]
    orders["orders"]
    payments["payments"]
    products["products"]
    shop["shop"]
    shop_tasks["shop-tasks"]

    cart --> tax_rules
    invoicing --> tax_rules
    orders --> tax_rules
    payments --> tax_rules
    products --> tax_rules
    shop_tasks --> tax_rules
    tax_rules --> shop
    tax_rules -. "tax_rate.added" .-> shop_tasks

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class cart,orders,products core;
    class invoicing,payments,shop,shop_tasks supporting;
    class tax_rules centre;
```

<!-- module-graph:tax-rules:end -->

## Who can do what

Every rule this module declares and who holds it, role by role.

<!-- permissions:start -->

| Rule             | Set                 | `guest` | `unverified` | `customer` | `manager` | `warehouse` | `support` | `editor` | `moderator` | `admin` | `operator` | Credential | What it lets them do                                             |
| ---------------- | ------------------- | ------- | ------------ | ---------- | --------- | ----------- | --------- | -------- | ----------- | ------- | ---------- | ---------- | ---------------------------------------------------------------- |
| `read:TaxRule`   | `TaxRuleDisplay`    | —       | —            | —          | —         | —           | —         | —        | —           | ✅      | —          | ✅         | List the VAT rates and VAT country rules, past and future.       |
| `create:TaxRule` | `TaxRuleManagement` | —       | —            | —          | —         | —           | —         | —        | —           | ✅ ⚡c  | —          | —          | Add a VAT rate or a VAT country rule, dated from today or later. |

✅ held · `own` only the caller’s own rows · ⚡c / ⚡s needs a freshly proved session (critical / sensitive) ·
Credential: ✅ when an API key or a personal token can hold the rule, ✅ not `kind` when that kind cannot, — when none can (a tier without a credential module makes none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.generated.yaml`, asked of the
evaluator — [Authorization](../understand/authorization.md) explains the model.

<!-- permissions:end -->

## The story

The VAT a price is split by used to be two environment variables, one rate for "standard" and one for
"reduced". A shop in Italy charges four rates, and a rate changes by law on a given day, so the rates
are now **data an admin adds**: one entry per tax class and start day, never edited, never removed. A
wrong entry is corrected by adding another for the same class and day; the newest wins.

Three kinds of entry, one list and one add each (no read by id, no update, no delete):

| Kind             | Route                          | Keyed by                | Holds                                                         |
| ---------------- | ------------------------------ | ----------------------- | ------------------------------------------------------------- |
| VAT rate         | `/tax-rules/rates`             | class, start day        | the decimal rate                                              |
| Exemption reason | `/tax-rules/exemption-reasons` | reason `key`, start day | optional VATEX code, wording, Natura code, legal reference    |
| Country setting  | `/tax-rules/country-settings`  | start day               | the allowed VAT categories (`S`, `Z`, `E`) and the stamp rule |

Every entry carries `createdAt` and `createdBy` (a user id, or `system` for the starting values).

The class names and the category list are not here: they are `shared/rules/vat.yaml` (the Directive's
names: `standard`, `reduced`, `second_reduced`, `super_reduced`, and `zero`, which is always 0 and takes
no entry). The `TaxClass` enum on a product is that list; a unit test keeps the two equal.

### What is in force on a day

```mermaid
flowchart LR
    Q["rateFor(class, at)"] --> F["entries of the class<br/>with validFrom ≤ at"]
    F --> N["newest validFrom,<br/>then newest createdAt"]
    N --> R["its rate"]
    F -->|none| U["undefined: no rate in force"]
```

- `rateFor(taxClass, at)` answers the rate, `0` for the zero class, or nothing when no entry of the class has started.
- `countryRulesAt(at)` answers the newest country setting started by then, and of each exemption reason `key` its newest entry started by then.
- A start day before today (on the shop's calendar, `Shop.timeZone`) is a 422, except for the first entry of a rate class or an exemption reason key, which may start earlier ([before the first entry](#before-the-first-entry)); a country setting keeps the rule. Today is allowed, so a same-day correction also changes what `rateFor` answers for the earlier hours of today: a document issued before the correction kept the old figure, one issued after has the new.

### When a class has no rate

Checkout and a staff order refuse a line whose class has no rate in force, before anything is written or held:
`409 CART_TAX_RATE_MISSING` and `409 ORDER_TAX_RATE_MISSING`, each with `details.lines` (`productId`, `title`, `taxClass`). The standard class is always checked, because every order freezes the standard rate for shipping that follows no line. The refusal announces `order.tax_rate_missing`; [`shop-tasks`](./shop-tasks.md) opens one `tax_rate_missing` review per class for the holders of `TaxRuleManagement`, and closes it when a rate is added for the class (`tax_rate.added`), a future start included: the next refusal opens it again if the class still has none in force. See [the staff page](../use-the-shop/when-something-goes-wrong-invoices-and-vat.md).

### Starting values

`npm run tool -- tax-rules:bootstrap`, run by `deploy:setup` (and by the `setup` service of the compose stack and the Kubernetes Job) after `access:bootstrap`, writes the shop country's starting entries from `defaults.countries.yaml`:

- each kind is written only while it has **no entry at all**, so a second run adds nothing, and a kind the staff has started is theirs;
- the entries are credited to `system` and audited as the system actor;
- editing the file changes nothing on a database that already has entries;
- a country the file does not start gets a warning in the log and nothing else: the admin adds every entry before the first sale.

The Italian figures in the file are best-effort research that no accountant has reviewed (see the alert in the repository README and on [the docs home](../index.md)).

### Starting a rate or a reason before its first entry {#before-the-first-entry}

A rate or an exemption reason may start **before today** when nothing earlier exists for its class (or its key): the shop can say what was in
force before it began using the app, and a payment recorded for that earlier day then finds its rate. Every later period is still refused ("not
before today"). A country setting keeps "not before today" in every case. A day with nothing in force is refused when a payment is recorded: see
[payments-offline](./payments-offline.md#the-received-day).

### The goodwill window {#goodwill-window}

A country setting may carry `goodwillVatWindow` (months): how long after the money arrived a goodwill refund still carries its VAT back.
Italy's starting entry holds 12. `payments` reads it and publishes `goodwillVatUntil` on the payment (the day the money arrived plus the window), staff-only;
the refund screens warn past it and never block. The words of the warning are [LEGAL TEXT NEEDED: the late-goodwill refund warning, EN + IT. Who writes it: the shop's lawyer. Lorem ipsum dolor sit amet, consectetur adipiscing elit.]

### What a line freezes, and what is published {#line-freezes}

A line freezes the exemption reason's key, wording, VATEX code, Natura code and legal reference at checkout. The module publishes `vatRules`
(the Directive's class names, the EU member list and the EU-wide threshold: `shared/rules/vat.yaml`). The country's allowed categories are a
filter for the product form only; payment never reads them. The review `tax_category_review` is opened from `order.line_category_unresolved` and
closed by the line-category fix on the order ([invoicing](./invoicing.md#line-category)).

## Who is told

- **Mails:** none.
- **Notice codes:** none.
- **Review reasons:** none opened here; the `tax_rate_missing` review on link type `tax_class` is [`shop-tasks`](./shop-tasks-todos.md)'s, opened from `order.tax_rate_missing` and closed from `tax_rate.added`.
- **Events:** emits `tax_rate.added` (outbox), for every rate entry written, whatever day it starts. Listens to none.
- **Webhooks:** none.

## The pipeline

Every route sits behind one gate and one permission rule: `read:TaxRule` for a list, `create:TaxRule` (`stepUp: critical`, a fresh sign-in) for an add. Admin only; there is no update or delete key.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 55}}}%%
flowchart LR
    A["admin"] --> G["getAuth + isAuthOrCredential"]
    G --> K["requirePermission<br/><i>read · create on TaxRule</i>"]
    K --> C["controller"]
    C --> S["service<br/><i>start day check, audit row</i>"]
    S --> R["append-only repository"]
    R --> D[("TaxRate · ExemptionReason · CountrySetting")]
    R -. "tax_rate.added" .-> O["outbox"]

    classDef public fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef store fill:#ccfbf1,stroke:#0f766e,color:#111827;
    class A,G,K public;
    class D store;
```

The repositories are typed `AppendOnlyLedger`, so an update or a delete is a compile error. Audit actions: `admin.tax_rate.*`, `admin.exemption_reason.*`, `admin.country_setting.*` (`viewed`, `created`).

## Read next

- [Modules overview](./start.md) — the whole context map
- [Adding & removing a module](../build/module-lifecycle.md) — what to do next
- [Module scaffolder](../build/module-scaffolder.md) — what generated this page
