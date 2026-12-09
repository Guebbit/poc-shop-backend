---
type: concept
audience: [developer]
---

# returns

Sending goods back, including the EU withdrawal button.

::: tip At a glance
**Owns** — the `Return` collection, outright: the request to send goods back — or the record that an
unshipped remainder was cancelled — its lines, and where it stands. A withdrawal is one of these.
**Depends on** — [`orders`](./orders.md) (the order a return is about, its owner, and the cancel a
withdrawal before dispatch becomes), [`inventory`](./inventory.md) (received goods back on sale),
[`payments`](./payments.md) (the refund, and `payment.refunded` closing the return) and
[`delivery`](./delivery.md) (what has shipped, what remains of each fulfillment order, and the
delivery a withdrawal refunds) and [`shop`](./shop.md) (where goods come back to, who pays the postage).
**Breaks if you change** — `orders`' `OrderActions.withdraw`/`withdrawUntil` (the button reads them)
and `orders`' `withdrawById`; `payments`' `openReturnRefund`, `sendOpenedRefund` and the `returnId` on a refund.
:::

## Its neighbourhood

<!-- module-graph:returns:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    returns["returns<br/><i>this module</i>"]
    delivery["delivery"]
    inventory["inventory"]
    orders["orders"]
    payments["payments"]
    shop["shop"]
    shop_tasks["shop-tasks"]
    stats["stats"]

    shop_tasks --> returns
    stats --> returns
    returns --> delivery
    returns --> inventory
    returns --> orders
    returns --> payments
    returns --> shop
    payments -. "payment.refunded" .-> returns
    returns -. "return.closed_by_hand" .-> shop_tasks
    returns -. "return.requested" .-> shop_tasks

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class orders core;
    class delivery,inventory,payments,shop,shop_tasks,stats supporting;
    class returns centre;
```

<!-- module-graph:returns:end -->

## Who can do what

Every rule this module declares and who holds it, role by role. The rule is what a route guard asks for; the set is what a role lists.

<!-- permissions:start -->

| Rule             | Set                | `guest` | `unverified` | `customer` | `manager` | `warehouse` | `support` | `editor` | `moderator` | `admin` | `operator` | Credential | What it lets them do                                                                                                                                                                   |
| ---------------- | ------------------ | ------- | ------------ | ---------- | --------- | ----------- | --------- | -------- | ----------- | ------- | ---------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `read:Return`    | `ReturnDisplay`    | —       | —            | —          | ✅        | ✅          | ✅        | —        | ✅          | ✅      | —          | ✅         | Read every return in the shop — the queue staff work through.                                                                                                                          |
| `update:Return`  | `ReturnManagement` | —       | —            | —          | ✅        | —           | ✅        | —        | ✅          | ✅      | —          | ✅         | Decide a return request — approve it, or decline it with a reason — cancel an approved return whose goods never came, and open a return or record a withdrawal on a buyer's behalf.    |
| `receive:Return` | `ReturnReceiving`  | —       | —            | —          | ✅ ⚡c    | ✅ ⚡c      | —         | —        | —           | ✅ ⚡c  | —          | —          | Record that the returned goods arrived — puts the units back on sale and returns the customer's money — or the buyer's proof of sending, which on a withdrawal opens the refund first. |

✅ held · `own` only the caller’s own rows · ⚡c / ⚡s needs a freshly proved session (critical / sensitive) ·
Credential: ✅ when an API key can be minted with the rule (a tier without an api-keys module mints none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.yaml`, asked of the
evaluator — [Authorization](../understand/authorization.md) explains the model.

<!-- permissions:end -->

## The story

Since 19 June 2026 an online shop in the EU must offer a "withdraw from contract here" button for
the whole withdrawal period, with a confirmation step and an acknowledgement on a durable medium
(Consumer Rights Directive Art. 11a, added by Directive 2023/2673). This module is that button.

The button is not a feature of its own. In Shopify, Medusa and commercetools it
is **a Return whose `reason` is `withdrawal`** — the same object a faulty-goods return uses, with a
legal deadline and an acknowledgement attached. So there is no separate endpoint: the button is
`POST /returns`.

Three objects, each owned once:

| Object                 | Owns                                                                        | Lives in                                   |
| ---------------------- | --------------------------------------------------------------------------- | ------------------------------------------ |
| **Return**             | the _request_: lines, reason, state                                         | this module                                |
| **Refund**             | the _money_: one record per attempt, on the payment                         | [`payments`](./payments.md#refund-records) |
| **Status projections** | `paymentStatus`, `fulfillmentStatus`, `returnStatus` beside the order's own | [`orders`](./orders.md)                    |

## The list row {#the-list-row}

`GET /returns` answers a `ReturnListItem`: id, order, status, reason, kind, dates and `actions`. The
customer's note, staff's decline message and the lines are `GET /returns/{id}`, the audited read; a
customer's own list is the same shape. See
[a list row is a list item](../reference/responses.md#a-list-row-is-a-list-item).

Staff can narrow it by `status`, `reason`, `orderId` and `proofOfSending` (`true` keeps the returns
with a proof of sending on file, `false` those without), and sort by `proofOfSendingAt`. The two
staff digest rows about late goods open the list on one value each
([the staff digest](./shop-tasks-notices.md#the-staff-digest)).

A buyer's list leaves out the returns of an order staff deleted: it is hidden from its buyer, as the order is.

## The lifecycle

```mermaid
stateDiagram-v2
    [*] --> closed: withdrawal before dispatch — the order was canceled, nothing comes back
    [*] --> approved: withdrawal after dispatch — a right, nothing to decide
    [*] --> requested: any other reason
    requested --> approved: staff approve
    requested --> declined: staff decline, with a reason
    approved --> approved: staff record the proof of sending, once
    approved --> received: goods arrive
    approved --> canceled: staff cancel it, the goods never came
    received --> closed: the money has gone back
    received --> closed: staff close it by hand (also when the payment had nothing left to refund)
```

Every move is one conditional write from the statuses that may precede it. The moves are one table
(`src/modules/returns/domain/lifecycle.ts`): `approve` and `decline` from `requested`, `receive` and
`cancel` from `approved`, `close` from `received`. The writes and the `actions` flags both ask it, and
a flag is the caller's permission key AND the table's answer for the return's status (and `cancel` is
also false once a proof of sending opened the refund). The proof of
sending is a stamp inside the receive window, not a move. The birth status is per door, not a move
either.

Two staff members deciding the same request race in the database and exactly one wins — the loser is told it was already decided (409). The one move
that is not conditional is the first: a withdrawal before dispatch is written `closed` at birth.

`declined` and `canceled` are final. A wrong decline is not undone: staff open a new return for the
same lines ([Declined by mistake](../use-the-shop/support.md#declined-by-mistake)), which is how
Shopify and Solidus fix it, so a decision stays a record and is never rewritten.

## Declining a request {#declining-a-request}

`POST /returns/{id}/decline` takes a **code** and, when the code is `other`, a **message** (Shopify's
`declineReason` plus `declineNote`; Solidus' `RefundReason` is a code list too).

Full detail: [Declining, closing and cancelling a return](./returns-statuses-and-cancellation.md#declining-a-request).

## Closing a return by hand {#closing-a-return-by-hand}

`POST /returns/{id}/close`, body `{ note }` (optional), moves a `received` return to `closed` when its
money will not follow the usual way: the refund was canceled
([payments](./payments.md#cancelling-a-refund)), or the customer was paid outside the shop. It is
Shopify's `returnClose`.

A receipt whose payment had nothing left to give opens no refund and leaves the return `received`:
staff get a `return_refund_short` to-do, and **Close return** clears it.

Full detail: [Declining, closing and cancelling a return](./returns-statuses-and-cancellation.md#closing-a-return-by-hand).

## Canceling a return {#canceling-a-return}

`POST /returns/{id}/cancel`, body `{ note }` (optional), moves an `approved` return whose goods will
never arrive to `canceled`. It is Shopify's `returnCancel` and Solidus' return-authorization cancel.
A withdrawal, born `approved`, can be canceled too.

Full detail: [Declining, closing and cancelling a return](./returns-statuses-and-cancellation.md#canceling-a-return).

## The events {#the-events}

`return.requested`, `return.received` and `return.closed` are public webhooks, so each rides the
[transactional outbox](../understand/outbox.md): the row is written in the transaction of the move it
announces, keyed on the **order** (`aggregateId`), so one order's events reach `webhooks` in the
order they were written.

Full detail: [Declining, closing and cancelling a return](./returns-statuses-and-cancellation.md#the-events).

## The withdrawal button {#the-withdrawal-button}

The button is **server-driven**: `OrderActions.withdraw` says whether it is offered,
`OrderActions.withdrawBlocked` says why not (`all_excluded`, `window_closed` or `nothing_left`, the
first that applies, from `withdrawalRefusalOf` in `orders/domain/withdrawal.ts` — the same function
the door asks, so the two cannot disagree) and `OrderActions.withdrawUntil` says until when (the last day the buyer is told; a withdrawal is accepted one UTC day past it, [the grace day](./orders.md#the-withdrawal-window)). A
client shows the button **disabled with the reason**, never hidden. `OrderActions`' own description states the doctrine — a
client must not re-implement the lifecycle, because "a second copy in a separately deployed client is
how the two come to disagree". The frontend never counts the days. The clock itself is
[`orders`'](./orders.md#the-withdrawal-window).

Full detail: [The withdrawal button and its deadlines](./returns-withdrawal.md#the-withdrawal-button).

## Staff open a return for the buyer {#staff-open-a-return-for-the-buyer}

A buyer who phones, writes or walks in cannot always click the button. Staff holding `update:Return`
use the same door, `POST /returns` (Solidus has one endpoint for both; Shopify's `returnCreate`
takes `requestedAt` for the same reason). The order is the buyer's or, for such a caller, anyone's;
anyone else still gets a 404.

Full detail: [The withdrawal button and its deadlines](./returns-withdrawal.md#staff-open-a-return-for-the-buyer).

## Lines {#lines}

A return names what comes back: `lines` of `productId` and `quantity`, checked against what has
**shipped** (`delivery`'s fulfillment orders, per product) less what earlier non-declined returns
already took (`domain/quantities.ts`, pure). Goods that never left cannot come back; an order that
shipped in part offers only what did. No `lines`
means everything still left — the shape of a withdrawal. The title and the gross unit price are
frozen onto the line, so a refund of it reads the same later whatever the catalogue does.

Full detail: [Declining, closing and cancelling a return](./returns-statuses-and-cancellation.md#lines).

## The two deadlines {#the-two-deadlines}

An order freezes two deadlines the moment it is delivered, and a request is judged by the one that
belongs to its reason:

Full detail: [The withdrawal button and its deadlines](./returns-withdrawal.md#the-two-deadlines).

## The refund deadline {#the-refund-deadline}

Every refund `returns` opens, and the refund of a withdrawal before dispatch (`payments` opens that
one from `order.canceled`), is stamped with its legal deadline when the record opens: `dueBy`, and
`dueRule` for why. The stamp is stored, not recomputed, so a later change of time zone or setting
never moves a date a buyer was already owed.

Full detail: [The withdrawal button and its deadlines](./returns-withdrawal.md#the-refund-deadline).

### Proof of sending {#proof-of-sending}

See [The withdrawal button and its deadlines](./returns-withdrawal.md#proof-of-sending).

## Goods with no right of withdrawal {#goods-with-no-right-of-withdrawal}

Art. 16(c)–(d) of the Consumer Rights Directive takes the right away from some goods — those made
to the customer's specifications or clearly personalised, and those liable to deteriorate or expire
rapidly. A product carries `noWithdrawal: true` (an admin sets it in the
product form); the flag is **frozen onto each order line at checkout**, like every other line field,
so changing the product later cannot rewrite what a customer was sold.

Full detail: [The withdrawal button and its deadlines](./returns-withdrawal.md#goods-with-no-right-of-withdrawal).

## The statuses beside the order's own {#the-statuses-beside-the-order-s-own}

`orders` cannot import `payments` or `returns`, so it cannot derive the money or the return on read.
Both are **stamped by their owner through `orders`' own service door** (`markPaymentStatus`,
`markReturnStatus`), the way `delivery` reports a shipment. `fulfillmentStatus` reads the summary
`delivery` reports, so it is derived on read.

Full detail: [Declining, closing and cancelling a return](./returns-statuses-and-cancellation.md#the-statuses-beside-the-order-s-own).

## What the customer gets back {#what-the-customer-gets-back}

Receiving is where the two clocks meet, and they are kept apart on purpose:

A refund staff already paid in cash or by transfer is recorded with `paidOutside` on the receipt:
the record is born settled and no card is asked (`create:Refund` needed on top of `receive:Return`).

Full detail: [Remedies for a return](./returns-remedies.md#what-the-customer-gets-back).

## The remedy ladder {#the-remedy-ladder}

A faulty or wrong item (`defective`, `wrong_item`) is the legal guarantee, and the law gives the
buyer a ladder (Directive 2019/771 Art. 13): first a **repair or a replacement**, the buyer's
choice; then a price reduction or the money back. The buyer states a wish when they open the
return (`preferredRemedy`, 422 `RETURN_REMEDY_INVALID` for any other reason); staff choose the
`remedy` at receipt (`refund` by default). A withdrawal and a goodwill return always refund.

Full detail: [Remedies for a return](./returns-remedies.md#the-remedy-ladder).

## Reads for the stats

`returnService.returnedBuckets`, `returnedByProduct` and `returnedSeries` count units whose goods
were received (`received`, `closed`), dated by `receivedAt` in the shop's zone (index
`{status, receivedAt}`). A return asked for but not received counts nothing. [`stats`](./stats.md)
composes them into "units reversed" and the return rate.

## Cancelling what has not shipped {#cancelling-what-has-not-shipped}

Once any shipment left, an order can no longer be cancelled whole. What remains is cancelled **one
fulfillment order at a time**, as a Return of `kind: cancellation`, **closed when made**: its `lines`
are the remainder, and the refund of them follows the commit. The legal basis is CRD recital 40
(withdraw before delivery) and Commission Notice 2021/C 525/01 §5.5.1 (partial withdrawal); the
Shopify rule for the staff side: a partly shipped order cannot be cancelled, you refund the unshipped
items, under the Refund permission.

Full detail: [Remedies for a return](./returns-remedies.md#cancelling-what-has-not-shipped).

### The delivery across several cancels and returns {#the-delivery-across-several-cancels-and-returns}

See [Remedies for a return](./returns-remedies.md#the-delivery-across-several-cancels-and-returns).

## The order timeline

A return writes `return_requested`, `return_approved` (a withdrawal is opened already approved, so
both at once), `return_declined`, `return_received` and `return_closed`, and `proof_of_sending_recorded` when staff record a proof, on the order's
[timeline](./orders.md#the-timeline), each in the transaction of the move it narrates. A row holds
the return's id, the reason code and, for received and closed, the refund amount. A receipt and the
close it leads to name the staff member who received the goods; a return the payment sweep closes
later names no one. The customer's
`note` and staff's `declineMessage` are never copied (nor is the note of a hand close: it stays in the audit row): `reap:returns` owns their clock. A withdrawal
before dispatch and a cancelled remainder write no return rows, since the order's `canceled` and
delivery's `remainder_canceled` already say it.

## The options read

`GET /returns/options?orderId=` is the server's answer to "what can I still return, and what can I
still cancel?", so the frontend shows and never counts: `reasons` is what THIS caller can still name
([the two deadlines](#the-two-deadlines)): the buyer's open ones (none past every deadline), and
for staff holding `update:Return` every reason, with `exceptions` naming the non-withdrawal ones
already past their deadline (a preview of what opening them waives); `returnable` is the quantity per product that
has **shipped** and is not already coming back, empty while `reasons` is, with each line's
`withdrawable` flag (false for Art. 16 goods, which only a defect or a wrong item may name, and
which staff may take for a goodwill return); `cancelable` lists each fulfillment order with a
remainder and the exact refund cancelling it would owe (the delivery included when it takes the last
unit), each with `cancel`: whether THIS caller may cancel it. The buyer may inside the window and
unless the remainder holds excluded goods and the shop has started on the order; anyone else when
they hold the refund key. It is the
door's own rule (`cancelRefusalOf`), so a button is never offered that the door then refuses. The
owner reads their own order's, staff holding `read:Return` any. The cancel recomputes
under the lock, so what was quoted is what is refunded unless something moved in between.

## GDPR

`personalData` is a required manifest field. A return is keyed by `orderId` and **never** by
`userId`, so `collect` walks `findOwnOrders`'s ids exactly like
[`invoicing`](./invoicing.md) does (`personalData.collect`, no `erase`), and no `erase` is needed: `orders`' `detachUserId` already
breaks the link on the order. That is the Art. 17(3)(b)/(e) retention exemption `invoicing`
applies — a return is the same kind of legal record. `POST /account/export` carries a `returns`
section, staff's decline code and `declineMessage` included: a staff assessment of the customer is the customer's
data under Art. 15.

The free text is the exception to "kept": `npm run job reap:returns` unsets `note` and `declineMessage`
once a return has not changed for `NODE_RETURN_TEXT_RETENTION_DAYS`; status, lines, amounts and
dates stay. No early wipe on account erasure. The reasoning:
[Data Retention: free text on returns](#free-text-on-returns).

## Permissions

There is no `returns.self.*` key: a customer opening or reading their own return needs only to be
signed in, the way an order's own cancel works, and "own" is the ORDER's owner.

| Key              | Held by                                       | Does                                                                                                             |
| ---------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `read:Return`    | manager, warehouse, support, moderator, admin | reads every return                                                                                               |
| `update:Return`  | manager, support, moderator, admin            | approves or declines a request                                                                                   |
| `receive:Return` | manager, warehouse, admin                     | records the goods arriving, or the proof of sending (`stepUp: critical`)                                         |
| `create:Refund`  | moderator, admin                              | cancels an unshipped remainder, as a refund (`stepUp: critical`) — see [above](#cancelling-what-has-not-shipped) |

`receive` is narrower than `update` the way `start:Shipment` is narrower than
`update:Order`: the warehouse holds the parcel and may say it arrived, without being handed the
decision of whether the return was owed.

## Configuration

| Variable                          | Default | Meaning                                                                                            |
| --------------------------------- | ------- | -------------------------------------------------------------------------------------------------- |
| `NODE_RETURNS_RATE_LIMIT_MAX`     | —       | Per-account budget: see [the rate-limit budgets](../understand/security.md#the-rate-limit-budgets) |
| `NODE_RETURN_TEXT_RETENTION_DAYS` | `1095`  | Days without a change before `reap:returns` unsets a return's `note` and `declineMessage`          |

The return address (`NODE_RETURN_ADDRESS_*`) and who pays postage (`NODE_RETURN_POSTAGE_PAYER`) are
[`shop`'s](./shop.md#configuration). The postage payer is frozen on each return when it opens.

## Moved here from the shared pages

What the shop said in the shared pages that is about this module. Each part names its source page, which now carries the text every tier shares.

### From `build/demo-profile.md`

#### The clock

`Date` alone is faked (`@sinonjs/fake-timers`, `toFake: ['Date']`, `shouldAdvanceTime`), installed by
`scenarios/run-server.ts` before the app loads. Timers, the Mongo driver's heartbeats and
`performance` stay real, so nothing freezes. The interface and the slot the routes read it from are in
`scenarios/support/demo-clock.ts`, with the fake; the package is a dev dependency and a production
image never loads it. Why not short env windows: they cannot reach the 21-day withdrawal minimum or the
constants that are hard-coded, and they are process-wide.

```mermaid
flowchart LR
    Boot["boot"] --> Build["build the shop<br/>(HTTP flows)"] --> Quiet["wait: queues + outbox empty"] --> Snap["snapshot"] --> Listen["listen"]
    Restore["POST /__test/restore"] --> Purge["purge every queue"] --> Write["write the snapshot back"] --> Clear["clear Redis counters, cache"]
```

### From `understand/data-retention.md`

#### Free text on returns

A return carries a required `reason` (`withdrawal`, `defective`, `wrong_item`, `other`) and two
free-text fields.

Full detail: [Free text on returns](../understand/data-retention-holds.md#free-text-on-returns).

```mermaid
flowchart LR
    Erase["erasure<br/><i>one transaction</i>"] --> Cascade["every module's<br/>erase hook"]
    Erase --> Ledger[("erasure ledger<br/>userId, at, kind")]
    Cascade --> Gone["account gone"]
    Restore["restore an old snapshot<br/><i>app and cron stopped</i>"] --> Quarantine["quarantine:<br/>nothing reads it yet"]
    Ledger -. "newest copy: live DB<br/>or newest snapshot" .-> Quarantine
    Quarantine --> Reapply["ops:reapply-erasures<br/>--since snapshot"]
    Reapply --> Log["restoration log<br/><i>who, which snapshot, how many</i>"]
    Reapply --> Open["start the stack"]
```

### From `understand/outbox.md`

```mermaid
sequenceDiagram
    participant Svc as Service (payments)
    participant DB as Mongo (one transaction)
    participant Relay as relayOutbox
    participant Bus as Event bus
    participant Sub as Consumers (webhooks)

    Svc->>DB: state change + outbox row (same session)
    DB-->>Svc: commit
    Svc-)Relay: nudgeOutbox() — fast path
    Note over Relay: sweep:outbox every minute — backstop
    Relay->>DB: claim row (lockedUntil lease; re-checks nextAttemptAt)
    Relay->>Bus: emitDomainEvent(name, payload, eventId + aggregateId)
    Bus->>Sub: handler(payload, meta)
    alt every handler returned
        Relay->>DB: status = published
    else a handler threw
        Relay->>DB: attempts+1, nextAttemptAt = backoff
        Note over Relay,DB: after NODE_OUTBOX_MAX_ATTEMPTS: status = dead
    end
```

### From `understand/security-auth.md`

#### Where token verification happens

If access-token verification fails, the route returns `401` — a protected one and a public one alike (see [A bad bearer on a public page](shop.md#a-bad-bearer-on-a-public-page)). The client can then call refresh and retry with the new access token.

### From `understand/email-and-rendering.md`

#### Email pipeline

```mermaid
flowchart LR
    Event[App event<br/>e.g. password reset] --> Render[Render EJS template]
    Render --> Send[Nodemailer transporter]
    Send -->|SMTP| Provider[SMTP provider]
    Send -.OTel span.-> Tempo
```

#### PDF pipeline

```mermaid
flowchart LR
    Controller[Invoice controller] --> HTML[Render EJS to HTML]
    HTML --> Puppeteer[puppeteer-core launches browser]
    Puppeteer --> PDF[Return PDF stream]
    PDF --> Response[HTTP response]
```

#### Works with

- **[RabbitMQ](../understand/rabbitmq.md)** — email jobs are normally not sent synchronously. The controller calls `enqueueEmail()`, which publishes to the RabbitMQ `emails` queue and returns immediately. The `email.worker.ts` consumer picks up the job and calls Nodemailer in the background — so the HTTP response doesn't wait for SMTP. No mail carries a file: the message stays small and JSON-serializable. The few mails a person is waiting on (the verification, reset, two-factor, export-ready and deletion links) go to their own `worker.email.urgent` queue. With the broker configured but down the job is held in the database and a worker sends it; direct Nodemailer is only the no-broker path. → [How it's used — emails](../understand/rabbitmq.md#how-it-s-used)

### From `understand/authorization.md`

```mermaid
flowchart LR
    accTitle: Effective rules are the audience's plus the staff role's
    accDescr: The session and the account's verifiedAt pick one audience, a membership may add one staff role, and the caller holds the union. An API key gets only the guest rules and what it was minted with.
    S["session + verifiedAt"] --> A["audience<br/>guest · unverified · customer"]
    M["membership<br/>0 or 1 staff role"] --> R["staff role sets"]
    A --> U["effective rules"]
    R --> U
    K["API key"] -. "guest rules + its minted rules" .-> U
```

### From `understand/write-methods-conditional.md`

#### A create, a restore or an action answers the real tag

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    C->>S: POST /users/{id}/assign-role
    S-->>C: 200 + ETag "5.q81x…" + Content-Location /users/{id}
    C->>S: PATCH /users/{id} + If-Match "5.q81x…"
    S-->>C: 200 (not 412)
```

### From `understand/security-decisions.md`

The comparison is `timingSafeEqual`, not `===`: a byte-by-byte comparison that returns early leaks
the token's prefix to anyone willing to measure, and the whole token to anyone patient.

#### 401 or 403, and why the guards agree

- **401** — "authenticate and try again". The frontend redirects to login and returns the visitor
  to where they were aiming.
- **403** — "you are known and still refused". Logging in again would only loop.

### From `understand/analytics.md`

Consent travels through `CallerContext` the same way `ip`/`userAgent` do. For a logged-in caller
it is the stored `users.analyticsConsent`, once the account has answered (`analyticsConsentAt` records
when) — read fresh on every request, via `AuthContext`, settable through `PUT /account`. A stored
answer, yes or no, always wins: a header never overrides a withdrawal. Anonymous traffic has no
account to read, so the frontend forwards the visitor's own banner choice on the
`Analytics-Consent` request header — which also applies to a logged-in caller whose account was
never asked, so a choice made before login counts until `PUT /account` records it. A header-borne
grant is a client assertion with no server-side record behind it; the stored field is what you can
produce under Art. 7(1), so record it as soon as you have an account to record it against. The header
carries the three answers: `true`, `false`, or absent (never asked, as is any word it does not
recognise). A background job asks nothing of anyone, so its context carries no answer. An OAuth sign-up
after a guest's decline is counted once with the setting off; its first `PATCH` of the no then deletes it under PostHog.

```mermaid
sequenceDiagram
    participant E as users erase()
    participant O as outbox
    participant S as users subscriber
    participant P as PostHog API
    E->>O: user.erased (same transaction as the delete)
    O->>S: after commit
    S->>P: POST persons/bulk_delete {distinct_ids, delete_events}
    P-->>O: 2xx = published, anything else = retry with backoff
```

### From `understand/defences/authorization.md`

#### Object-level: whose row is it

The rule this codebase follows: **a caller's own resource is looked up scoped to their id, rather than
fetched by id and checked afterwards.** The difference matters because the second shape can leak
existence through timing and error codes even when it refuses correctly. Two reads still fetch by
id first (`returns/services/read.ts`, `api-keys/services/api-keys.ts#revoke`), then answer the same
404 for a missing row and a row that is not the caller's, so the status code never tells them apart.

### From `understand/tool-map.md`

#### Tool map

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 55, 'rankSpacing': 75}}}%%
flowchart LR
    subgraph Core["Core stack"]
        Runtime[Runtime\nExpress · Node · Zod]
        Security[Security\nHelmet · JWT · rate-limit]
        Mongo[MongoDB & Mongoose]
        Redis[Redis Cache]
    end

    subgraph Async["Async + outbound"]
        Rabbit[RabbitMQ\nmessage queue]
        Mail[Email & PDF\nnodemailer · Puppeteer]
    end

    subgraph Obs["Observability"]
        Winston[Winston\nlogs]
        Prometheus[Prometheus\nmetrics]
        OTel[OpenTelemetry\ntraces]
        Tempo[Tempo\ntrace storage]
        Loki[Loki\nlog storage]
        Grafana[Grafana\ndashboard UI]
        Analytics[Analytics\nUmami or PostHog]
    end

    subgraph Project["Project workflows"]
        Testing[Testing & Docs]
        Dependencies[Package dependencies]
        Scripts[Package scripts]
        Containers[Docker & Podman]
    end

    OTel --> Tempo --> Grafana
    Winston --> Loki --> Grafana
    Prometheus --> Grafana

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef async fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef obs fill:#ede9fe,stroke:#7c3aed,color:#111827;
    classDef project fill:#fce7f3,stroke:#db2777,color:#111827;
    class Runtime,Security,Mongo,Redis core;
    class Rabbit,Mail async;
    class Winston,Prometheus,OTel,Tempo,Loki,Grafana,Analytics obs;
    class Testing,Dependencies,Scripts,Containers project;
```

#### Read by intent

| Group         | Page                                                                 | What you'll find                                                                                                               |
| ------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Core          | **[Security](../understand/security.md)**                            | Helmet, CORS, rate limiting, JWT split-token auth, argon2id: every guardrail between the internet and your controllers.        |
| Async         | **[Email & PDF Rendering](../understand/email-and-rendering.md)**    | Nodemailer + EJS for transactional email; Puppeteer for async PDF generation (invoices).                                       |
| Observability | **[Observability Reference](../operate/observability-reference.md)** | Full picture of logs, metrics, traces, and dashboards as one system — start here.                                              |
| Observability | **[Winston & Audit Logs](../operate/winston.md)**                    | Structured request/app logs to Loki, and the audit trail — logged for compliance, stored in Mongo for the admin endpoint.      |
| Observability | **[Prometheus](../operate/prometheus.md)**                           | Numeric time-series: request rates, latency histograms, business counters, alert rules.                                        |
| Observability | **[Gatus](../operate/gatus.md)**                                     | The off-host heartbeat: raises the alarm when Alertmanager's `Watchdog` pings stop, and checks `/livez` and TLS from outside.  |
| Observability | **[Tempo](../operate/tempo.md)**                                     | Stores and queries distributed traces; correlates with Loki logs via shared `trace_id`.                                        |
| Observability | **[Loki](../operate/loki.md)**                                       | Stores and queries log streams; links forward to Tempo traces via injected `trace_id`.                                         |
| Observability | **[Grafana](../operate/grafana.md)**                                 | Dashboard UI reading Prometheus, Tempo, and Loki in one place — the normal entry point for all observability work.             |
| Observability | **[Frontend Observability](../operate/frontend-observability.md)**   | How the paired frontend reuses this stack (Faro + Alloy, Umami) instead of Sentry/PostHog cloud — plus the heavy upgrade path. |

### From `understand/redis-cache-keys.md`

#### Entry size is bounded

Caching turns a cheap request into long-lived server state, and that is a different risk from
simply answering it: `GET /products` is public and `setCache(3600, …)` keeps its answers for an
hour. The declared-parameter key above bounds how many entries a caller can mint; this bounds how
large any one of them may be, at whatever size the endpoint happens to return.

This is deliberately independent of the request layer's own bounds. `PageSize.maximum` is `100`
in `openapi.yaml` and a full page of products serializes to roughly 50 KB, so the guard never
fires in normal traffic; it exists so the property holds regardless of which endpoint is writing,
and regardless of whether that endpoint's page size is ever raised.

### From `build/run-locally.md`

#### Check it worked {#check-it-worked}

```bash
curl http://localhost:3000/                          # health probe — also returns trace headers
curl http://localhost:3000/products                  # the seeded demo data
curl http://localhost:3000/observability/metrics      # Prometheus exposition
```

```mermaid
flowchart LR
    Demo["npm run demo"] --> Throwaway[("throwaway mongod\nin a temp dir")]
    Compose["npm run compose:restart\n(app container)"] --> Volume[("boilerplate_mongodb_volume\ndatabase container")]
    HostDev["npm run host -- dev"] --> Volume

    Throwaway -.->|"process exits"| Gone(["gone"])
    Volume -.->|"compose down -v"| Gone

    classDef cmd fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef store fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef gone fill:#fee2e2,stroke:#dc2626,color:#111827;
    class Demo,Compose,HostDev cmd;
    class Throwaway,Volume store;
    class Gone gone;
```

### From `understand/mongodb-mongoose.md`

#### Seeds

Seeds populate the database with **known test data** for local development.
The seed runner lives in `scenarios/apply.ts` and uses the Mongoose repository layer (not raw Mongo), so pre-save hooks (e.g. password hashing) run normally.

### From `understand/events-and-logging.md`

#### Seven signals, four destinations

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 35, 'rankSpacing': 60}}}%%
flowchart LR
    LOG["logger"] --> STDOUT["stdout"]
    AUDIT["emitAuditEvent"] --> STDOUT
    AUDIT --> MONGO[("Mongo<br/>auditlogs")]
    STDOUT --> LOKI[("Loki")]

    ANALYTICS["emitAnalyticsEvent"] --> SINK[("Umami / PostHog")]
    METRICS["metric counters"] --> PROM[("Prometheus")]
    TRACES["withSpan"] --> TEMPO[("Tempo")]

    STREAM["streamObservabilityMetrics"] ==> SSE["SSE · admin dashboard"]
    QUEUE["enqueueEmail<br/>publishToQueue"] ==> RMQ["RabbitMQ · workers"]

    classDef sig fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef sink fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef cross fill:#ede9fe,stroke:#7c3aed,color:#111827;
    class LOG,AUDIT,ANALYTICS,METRICS,TRACES,STREAM,QUEUE sig;
    class STDOUT,LOKI,MONGO,SINK,PROM,TEMPO sink;
    class SSE,RMQ cross;
```

### From `build/contract-fragmentation-other-bundles.md`

```mermaid
flowchart LR
    W["webhooks/asyncapi.yaml<br/>server + Id + WebhookHeaders"] --> S["webhooks section"]
    D["delivery/asyncapi.webhooks.yaml"] --> S
    O["orders/asyncapi.webhooks.yaml"] --> S
    P["payments/asyncapi.webhooks.yaml"] --> S
    R["returns/asyncapi.webhooks.yaml"] --> S
    U["users/asyncapi.webhooks.yaml"] --> S
    E["notes/asyncapi.webhooks.yaml"] --> S
    S --> B["asyncapi.yaml +<br/>asyncapi.public.yaml"]
```

#### Extending another module's contract (`x-extends`) {#extending-another-modules-contract}

The fragment's `x-extends` maps a schema name to what it appends. Both formats read the map with
`scripts/contracts/extends-map.ts`, so a map that is not string lists, an empty list, a repeated
entry or an undeclared variant fails the bundle the same way on either side. In OpenAPI the owner
(`<owner>` in the file name) must be a module with an `openapi.yaml` that declares every extended schema,
or `root`: `openapi.root.yaml` extends `shared/contracts/openapi.root.yaml`, for an answer the kernel serves
and modules add to (`Config`, `AccountView`):

### From `understand/modules-template.md`

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 40, 'rankSpacing': 50}}}%%
flowchart LR
    IAM["AppModule"]
    R["<b>routed</b><br/>mounts: basePath + routes<br/><i>every other module</i>"]
    H["<b>headless</b><br/>no mounts<br/><i>access</i>"]
    IAM --> R
    IAM --> H
    classDef t fill:#dbeafe,stroke:#2563eb,color:#111827;
    class IAM,R,H t;
```

### From `understand/redis-cache.md`

#### Entry size is bounded

Caching turns a cheap request into long-lived server state, and that is a different risk from
simply answering it: `GET /products` is public and `setCache(3600, …)` keeps its answers for an
hour. The declared-parameter key above bounds how many entries a caller can mint; this bounds how
large any one of them may be, at whatever size the endpoint happens to return.

### From `understand/observability-layer.md`

#### The layer, in one table

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 50}}}%%
flowchart LR
    M["a module's own<br/><i>metrics.ts · audit.ts · analytics.ts</i>"] -->|declares onto| R["infrastructure's shared mechanism<br/><i>metrics-registry · audit map · analytics port</i>"]
    R --> E["GET /observability/*<br/><i>reads by NAME, never by import</i>"]

    classDef mod fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef infra fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef out fill:#dcfce7,stroke:#16a34a,color:#111827;
    class M mod;
    class R infra;
    class E out;
```

#### What this layer does NOT have, and probably should not

- **No log→trace correlation beyond `trace_id`.** The logger lifts `trace_id` into every line, which
  is what Grafana needs to jump from a log to a span. Nothing more elaborate is warranted.
- **No RED/USE dashboards in-repo.** They live in the Grafana provisioning, not in application code.
- **No per-domain latency histograms.** One HTTP histogram labelled by normalized route covers it; a
  histogram per module would multiply cardinality for a question the route label already answers.
- **No sampling.** Traffic in a boilerplate does not need it, and adding it changes what every
  percentile means.
- **No reachability probes in the health endpoint.** See property 4 above — the connection state is
  what the adapters act on anyway, so reporting it is the truth the application runs on rather than a
  second opinion obtained by opening a socket.

#### Read next

- [Observability Stack Reference](../operate/observability-reference.md) — the external stack and its config
- [Observability Endpoints](../reference/observability.md) — what each route returns
- [Events & Logging](../understand/events-and-logging.md) — the log pipeline
- [Product Analytics](../understand/analytics.md) — event names, and which side emits them

### From `understand/modules-tiers.md`

#### The rule that forced the shape

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 35, 'rankSpacing': 40}}}%%
flowchart LR
    subgraph BAD1["❌ in a module"]
        u1[users] --> a1[account]
        a1 --> u1
    end
    subgraph BAD2["❌ in app"]
        m2[modules] --> app2[app]
        app2 --> m2
    end
    subgraph OK["✅ in kernel, behind a port"]
        m3[modules] --> p3[kernel]
        acct3[account] -.->|registers resolver| p3
    end
    classDef bad fill:#fee2e2,stroke:#dc2626,color:#111827;
    classDef good fill:#dcfce7,stroke:#16a34a,color:#111827;
    class u1,a1,m2,app2 bad;
    class m3,p3,acct3 good;
```

### From `understand/authorization-model.md`

**There is no wildcard of any kind.** No `manage`, no `all`. `admin` lists every declared tenant
set **by name** (bar the ones every signed-in account already gets from its
[audience](shop.md#everyone-is-a-customer-first)), spelled out in `shared/rules/authorization-roles.yaml` like
every other role, so a set a new module needs is one line in the module's own `authorization-roles.yaml`. The conformance suite
refuses a declared rule the list omits. See the file's own header note for why.

### From `understand/defences/denial-of-service.md`

#### Holding a resource

| Attack              | How it works                                                                                                            | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Held live streams   | one account opens `GET /notifications/stream` again and again; the request limiter counts opens, never held connections | `NODE_SSE_MAX_STREAMS_PER_USER` (default 12) and `NODE_SSE_MAX_STREAMS` (default 2000), counted per process in `infrastructure/http/sse.ts`: the extra open answers 429 (per account) or 503 (process full), both with `Retry-After`, and the slot returns when the stream ends. With several replicas (an orchestrator), the caps apply per replica.                                                                                                             |
| Storage exhaustion  | unlimited uploads or log flooding fill the disk                                                                         | Per-file byte ceiling plus the dedicated `uploadLimiter` budget — `rate-limit.ts#uploadLimiter`. Image LIFETIME follows its document — a replaced avatar/product image deletes the old one, a hard delete deletes the row's own — which bounds one account to its one current image rather than every image it ever uploaded; see [Files](../understand/defences/files-and-uploads.md#stored-file-lifetime). A global quota across all uploads is 🚧 coming soon. |
| Account lockout DoS | the attacker locks victims out by guessing                                                                              | The per-account budget can be spent by a stranger, so the owner keeps a way around it (a familiar-device cookie) and the throttle lifts by itself — see [Account lockout as DoS](../understand/defences/authentication.md#guessing-the-credential).                                                                                                                                                                                                               |

### From `understand/i18n.md`

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 50}}}%%
flowchart TD
    H["Accept-Language"] --> N["negotiate against<br/><i>the served languages</i>"]
    H -.->|"first choice is a draft,<br/>caller may read drafts"| D["previewed: answered in it,<br/><i>private, no-store</i>"]
    N --> P["one language: <b>es</b>"]
    P --> L["Content-Language: es<br/><i>the audience, RFC 9110 §8.5</i>"]
    P --> T["translated text and search<br/><i>read in es</i>"]
    P --> W{"does the API have<br/>a file for es?"}
    W -->|"yes"| F1["its own wording"]
    W -->|"no"| F2["the fallback's wording<br/><i>key by key</i>"]
    P --> S["signup saves es,<br/>snapshots freeze es"]

    classDef req fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef step fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef fallback fill:#fef3c7,stroke:#d97706,color:#111827;
    class H,N,P req;
    class L,T,S,F1 step;
    class W,F2 fallback;
    class D step;
```

- **A language with no file is served, with fallback wording.** Registered as a row and switched
  on, Spanish gets its own translated text and its own `Content-Language`; a message the API has no
  Spanish for falls back to the fallback language, one key at a time. The label names the audience
  the answer is written for, not every word inside it
  ([RFC 9110 §8.5](https://www.rfc-editor.org/rfc/rfc9110#section-8.5)). `t` is bound to the
  fallback for such a language, so `i18next` is never asked for a code it was not given (it logs a
  rejection for every call otherwise, with `supportedLngs` set).
- **A language switched off is never picked** — except for a staff preview. A caller allowed to
  read drafts whose first `Accept-Language` choice is a draft is answered in it by the catalogue
  reads, uncached ([previewing a draft](locales.md#previewing-a-draft)). The request,
  the emails and the snapshots all use
  the fallback language instead, also when it was switched off after a user saved it. A tag nobody
  registered still falls back the same way. A mail's link opens the language its words are in:
  the tag, then its base language (`it-CH` opens `/it/`), then the fallback, whichever is served
  first.
- **One known edge.** A mail formats its dates and amounts with `Intl` in the recipient's saved
  tag as written, so for a language switched off since the recipient saved it the words are in the
  fallback language and the dates and amounts keep that language's format. It is cosmetic and
  limited to those recipients; the words, the links and the order snapshot all follow the fallback.
- **The manifest tells the frontend.** A deployed language that is switched off is listed in
  `GET /locales` with `active: false`, so a client that bundles its own copy of the language knows to
  stop offering it.

1. **The files still stand alone.** Nothing in the overlay is awaited on the request path, and an
   empty overlay is indistinguishable from no overlay. Mongo down, provider unregistered, refresh
   never called — `t()` resolves from the deployed files exactly as it did before overrides
   existed. This is the property the whole locales module was arranged around, and the one the
   addition was most at risk of quietly spending.
2. **Overrides never accumulate.** A refresh restores the file baseline **before** re-applying, so
   deleting a row actually removes its effect. Merging onto whatever the last refresh left would
   make a deleted override permanent until a restart — the failure nobody reports, because it looks
   like the delete simply did not save. Every supported language is restored, not just the ones the
   refresh carries overrides for.
3. **Only a language with a file can have its API wording overridden.** i18next holds resources
   only for the deployed files, so an override row for a language with none has nothing to land on.
   Such a language is still served (translated text, screens) with the fallback's wording, and its API
   override rows are skipped and logged.

### From `understand/security-rotation.md`

#### Signing-key rotation

```mermaid
sequenceDiagram
    participant Op as Operator
    participant App as Deployment
    Op->>App: ring = new,old (deploy)
    Note over App: signs with ring[0] (new), verifies by kid against either
    Op->>Op: wait the longest refresh window, or force logout-all
    Op->>App: ring = new (deploy)
    Note over App: tokens signed with old now answer 401, log in again
```

### From `understand/tenancy.md`

#### 4 · What one client stack contains

```mermaid
flowchart TB
    Proxy(["TLS-terminating proxy\n(not shipped — put any in front)"]) --> App
    subgraph Stack["one client's compose.production.yaml"]
        Setup["setup\none-shot: db:sync + access:bootstrap"] -.->|"must finish first"| App["app"]
        Setup -.-> Cron["cron"]
        App --> DB[("database\nreplica set rs0")]
        Cron --> DB
        App --> Cache[("cache — Redis, optional")]
        App --> Limits[("limits — Redis, optional")]
        App --> Queue["queue — RabbitMQ, optional"]
        App --> Media[("media — Garage, the image bucket")]
    end

    classDef oneshot fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef app fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef data fill:#dcfce7,stroke:#16a34a,color:#111827;
    class Setup oneshot;
    class App,Cron app;
    class DB,Cache,Limits,Queue,Uploads data;
```

#### 5 · How a request finds its organisation

```mermaid
sequenceDiagram
    participant C as Caller
    participant R as account/session/resolver.ts
    participant U as userService
    participant S as access/services rolesOf()
    participant P as kernel/permissions.ts callerInScope()

    C->>R: bearer token
    R->>U: findAuthenticatableById(claims.sub)
    U-->>R: user (or none)
    R->>S: rolesOf(user.id, DEPLOYMENT_TENANT_ID)
    S-->>R: { tenant, platform } role names
    R-->>C: AuthContext { tenantId: DEPLOYMENT_TENANT_ID, roles }
    C->>P: callerInScope(context, 'tenant' | 'platform')
    P-->>C: Caller — tenantId proven `string` in tenant scope, `null` in platform scope
```

### From `build/contract-testing.md`

#### Tools

| Tool                        | Role                                                                                                                                                     |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [orval](https://orval.dev/) | Generates one strict, format-checking Zod schema per operation **and** documented status (`Login200Response`, `Login422Response`, …) from `openapi.yaml` |

### From `build/documentation-style.md`

#### Concept

````md
---
type: concept
audience: [developer]
---

#### <The idea, as a noun>

<One line: what this is and why a reader would care.>

```mermaid
<the shape of it>
```

#### Why it is built this way

#### Read next

- [<the page that goes deeper>](../build/x.md)
````

### From `understand/tools-explained.md`

#### The whole stack on one page

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 45}}}%%
flowchart TD
    subgraph RUN["Runtime & language"]
        NODE["Node.js · tsx"]
        TS["TypeScript"]
        EXPRESS["Express 5"]
    end

    subgraph DATA["Data"]
        MONGOOSE["Mongoose"]
        MONGO[("MongoDB")]
        REDIS[("Redis")]
        RMQ[("RabbitMQ")]
    end

    subgraph SEC["Request edge"]
        HELMET["helmet"]
        CORS["cors"]
        RATE["express-rate-limit"]
        JWT["jose · argon2id"]
        ZOD["Zod"]
        MULTER["multer"]
    end

    subgraph CONTRACT["Contract"]
        ORVAL["Orval"]
        SPECTRAL["Spectral"]
        MODELINA["Modelina"]
        PRISM["Prism"]
    end

    subgraph TEST["Testing"]
        JEST["Jest · ts-jest"]
        SUPERTEST["supertest"]
        MEMSERVER["mongodb-memory-server"]
        FC["fast-check"]
        STRYKER["Stryker"]
    end

    subgraph OBS["Telemetry"]
        OTEL["OpenTelemetry"]
        PROM["prom-client"]
        WINSTON["Winston"]
        POSTHOG["PostHog"]
    end

    SEC --> RUN
    RUN --> DATA
    RUN --> OBS
    CONTRACT --> RUN
    TEST -.-> RUN

    classDef run fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef data fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef sec fill:#fee2e2,stroke:#dc2626,color:#111827;
    classDef contract fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef test fill:#ede9fe,stroke:#7c3aed,color:#111827;
    classDef obs fill:#fce7f3,stroke:#db2777,color:#111827;
    class NODE,TS,EXPRESS run;
    class MONGOOSE,MONGO,REDIS,RMQ data;
    class HELMET,CORS,RATE,JWT,ZOD,MULTER sec;
    class ORVAL,SPECTRAL,MODELINA,PRISM contract;
    class JEST,SUPERTEST,MEMSERVER,FC,STRYKER test;
    class OTEL,PROM,WINSTON,POSTHOG obs;
```

### From `understand/defences/real-time.md`

#### Read next

- [Data layer](../understand/defences/data-layer.md) — the broker half of this family
- [Authorization](../understand/defences/authorization.md) — the permission rule this stream demands
- [Information disclosure](../understand/defences/disclosure.md#logs-and-telemetry) — what the metrics surface reveals
- [Observability layer](../understand/observability-layer.md) — what the stream is for

### From `understand/request-flow-strategies.md`

#### Async offloading

Heavy tasks (email, PDF generation) are pushed to [RabbitMQ](../understand/rabbitmq.md) so the HTTP response returns immediately.

### From `understand/strategic-ddd.md`

#### 3. Ubiquitous language — per context, not per app

What an identifier cannot carry is the meaning behind it, and that lives in
**[Glossary](../reference/glossary.md)** — one section per module, because the same word legitimately means
different things in two of them. `Soft delete` is a withdrawal from sale in `products` and a
destroyed account in `users`. Two different things, correctly. A single flat glossary would have to
collapse them into one entry that is wrong in both places, and **that divergence is the
bounded-context pattern**.

### From `build/testing-and-docs.md`

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 45, 'rankSpacing': 55}}}%%
flowchart TB
    subgraph one["The demo records, checked not published"]
        direction TB
        Seed["scenarios/*.ts<br/>the records, per module"]
        Seed --> Shop["shop.test.ts<br/>real seeders + real serializers"]
    end

    subgraph two["Two generators, two questions"]
        direction TB
        Factories["src/modules/*/factories.ts<br/><i>give me A product</i>"]
        ContractData["tests/support/contract-data.ts<br/><i>give me an ILLEGAL one</i>"]
    end

    classDef source fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef mapper fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef gen fill:#dcfce7,stroke:#16a34a,color:#111827;
    class Seed source;
    class Shop mapper;
    class Factories,ContractData gen;
```

### From `build/contract-request-data.md`

#### Architecture

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 55, 'rankSpacing': 70}}}%%
flowchart TB
    Schema["api.generated/schemas.zod.ts\ne.g. CreateProductBody"] --> Walk["buildValue(schema)\nwalks _zod.def recursively"]
    Seed["RANDOM_DATA_SEED\nor a fresh value, printed once"] --> PRNG["Mulberry32\nseeded once per process"]
    PRNG --> Walk
    Walk --> Valid["validPayload()\nevery field populated,\nincluding optional ones"]
    Walk --> Base["one base valid payload"]
    Base --> Mutate["mutate exactly one field\nper case"]
    Mutate --> Invalid["invalidPayloads()\nmissing / too short / too long /\nwrong format / wrong type"]

    Valid --> Send["POST the real endpoint"]
    Invalid --> Send
    Send --> Result{"status?"}
    Result -->|"valid → 2xx"| Pass1["validator honours its contract"]
    Result -->|"valid → non-2xx"| Tight["validator TIGHTER than spec —\nreal finding, see below"]
    Result -->|"invalid → 422"| Pass2["validator enforces its contract"]
    Result -->|"invalid → 2xx"| Lax["validator LAXER than spec —\nreal finding, see below"]

    classDef schema fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef gen fill:#ddd6fe,stroke:#7c3aed,color:#111827;
    classDef req fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef good fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef bad fill:#fee2e2,stroke:#dc2626,color:#111827;
    class Schema,Seed schema;
    class Walk,PRNG,Valid,Base,Mutate,Invalid gen;
    class Send,Result req;
    class Pass1,Pass2 good;
    class Tight,Lax bad;
```

### From `understand/image-processing.md`

#### The residual race, and why it's awaited

`pendingImageKey` can still end up set even though the broker is down: `queueState()` is a cached
signal, not a probe on every request, so the very first request after a broker dies (before
anything has failed against it yet) still takes the queue path. When `enqueueImageDigest`'s
`dispatchJob` call then finds the broker down, the job is held in the durable fallback queue and the
heavy worker digests it (`worker-heavy`; see [When the broker is down](../understand/rabbitmq.md#when-the-broker-is-down)).
Only with no broker configured at all does it run the digest inline — same code, but reached from the shared `enqueueIfImagePending` helper that `users`'/`products`'
`enqueueIfPending` both call, instead of the middleware. That fallback is **awaited**, not
fire-and-forget: without it, the response can return
before the file is on disk, and if the document changes before the inline run's writeback
resolves, the conditional writeback described below "corrects" it by deleting the file the inline
run just promoted.

#### Clearing an image, and records with none

- **`imageUrl: null` unsets the field.** `imageUrl`, `thumbnailUrl` and `pendingImageKey` are
  removed from the document; nothing is written in their place. The old file and its thumbnail
  are deleted only after the save has landed (`applyImageWriteback` returns the old url, the
  service hands it to `imageStore.remove`).
- **A record with no image has no `imageUrl` at all** — on create as much as after a clear. Reads
  omit the field, and the frontend draws its own placeholder.
- **A provider avatar is re-hosted once, at OAuth signup** (`adapters/remote-image.ts`): downloaded
  through the SSRF guard (https only, pinned DNS, no redirect, 5 s, size-capped), digested like an
  upload, and stored locally. The provider's url is never kept, so no render sends a viewer's IP to
  that host. `rehostRemoteImage` rejects on any failure; the signup (`account/services/oauth.ts`)
  catches it, logs a warning and creates the account without an image.

#### Maintenance

- **`npm run job reap:quarantine`** — deletes quarantine files older than
  `NODE_QUARANTINE_RETENTION_HOURS`. Meant to run periodically (cron, a scheduled container task);
  a normal run of the pipeline never leaves a file behind for it to find.
- **`npm run job reap:orphaned-images`** — deletes a promoted image or thumbnail no current document
  references and that is over an hour old. Scheduled nightly. Two things leave orphans: a refused
  upload whose request died before the close hook ran (a refused one is deleted by that hook, see
  below), and a repeated `npm run demo`/e2e cycle that reseeds an EPHEMERAL Mongo under files on a
  persistent `public/images/`. Reference-based rather than age-based — see the script's own
  docblock for why a promoted image cannot be swept the way quarantine is.

### From `understand/start.md`

#### A **domain** is one area of the business

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 40, 'rankSpacing': 45}}}%%
flowchart TD
    APP["<b>the application</b>"]
    APP --> N["📝 <b>notes</b><br/><i>what is written</i>"]
    APP --> K["🔑 <b>sign-in</b><br/><i>who may write it</i>"]

    classDef app fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef dom fill:#dbeafe,stroke:#2563eb,color:#111827;
    class APP app;
    class P,C,O,U dom;
```

#### The confusing part: a domain contains a folder called `domain/`

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 35, 'rankSpacing': 40}}}%%
flowchart TD
    D["📦 <b>orders</b> — the domain<br/><i>everything about orders</i>"]
    D --> R["<b>routes.ts · controllers/</b><br/>the way in"]
    D --> S["<b>service.ts</b><br/>what happens"]
    D --> RP["<b>repository.ts · model.ts</b><br/>how it is stored"]
    D --> DM["<b>domain/</b> — the rules folder<br/><i>just the rules · no database · no HTTP</i>"]

    classDef dom fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef pure fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef normal fill:#f1f5f9,stroke:#64748b,color:#111827;
    class D dom;
    class DM pure;
    class R,S,RP normal;
```

### From `understand/request-flow.md`

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 55, 'rankSpacing': 80}}}%%
flowchart LR
    Req(["Every\nrequest"])

    subgraph Traces["Traces"]
        direction LR
        OTel["OTel SDK\nauto-spans"]
        Coll["OTel Collector"]
        Tempo["Tempo"]
        OTel --> Coll --> Tempo
    end

    subgraph Logs["Logs"]
        direction LR
        Win["Winston\nJSON to stdout"]
        Tail["Alloy"]
        Loki["Loki"]
        Win --> Tail --> Loki
    end

    subgraph Metrics["Metrics"]
        direction LR
        Prom["Prometheus\nscrapes /observability/metrics"]
    end

    Grafana["Grafana\ndashboard"]

    Req -.->|"span per\nHTTP · DB · Redis call"| OTel
    Req -.->|"one line per\nrequest + trace_id"| Win
    Req -.->|"http_requests_total\nlatency histogram"| Prom

    Tempo --> Grafana
    Loki  --> Grafana
    Prom  --> Grafana

    classDef req   fill:#f0fdf4,stroke:#16a34a,color:#111827;
    classDef trace fill:#ede9fe,stroke:#7c3aed,color:#111827;
    classDef log   fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef met   fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef ui    fill:#fce7f3,stroke:#db2777,color:#111827;

    class Req req;
    class OTel,Coll,Tempo trace;
    class Win,Tail,Loki log;
    class Prom met;
    class Grafana ui;
```

### From `understand/tactical-ddd.md`

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 40}}}%%
flowchart LR
    REQ["GET /notes, GET /notes/{id}<br/><i>caller: owner | staff</i>"] --> L["domain/lifecycle.ts<br/>noteActionsFor(status)"]
    L --> C["services/actions.ts<br/>the caller half: keys, ownership"]
    C --> A["actions: { publish, archive, unarchive, update, delete }"]
    REQ2["GET /users/{id}"] --> UA["actions: { restore, activate, deactivate, … }"]
    REQ3["a scaffolded module's GET /x/{id}"] --> E["domain/ rule + services/actions.ts"]
    E --> EA["actions: { update, delete }"]
    A --> UI["client renders controls"]
    UA --> UI
    EA --> UI

    classDef pure fill:#dcfce7,stroke:#16a34a,color:#111827;
    class L pure;
```

### From `understand/tactical-ddd-money.md`

#### At rest: Decimal128

- **One definition.** `moneyPath()` in `src/infrastructure/persistence/money-field.ts` is how a
  model declares a money field, and `moneyPlugin` is what a lean read needs. Decimal128 has no `min`,
  so `nonNegative` is a validator.
- **Reading a sum.** `toMinorUnits` takes the `Decimal128` of a `$sum` as text and moves the digits;
  it never multiplies a float. A `number` is still multiplied and rounded, for the callers that hold one.
- **On the wire.** Every amount is a decimal string padded to its currency's ISO 4217 places (`"19.90"` EUR, `"1000"` JPY, `"1.500"` KWD), so two equal amounts are equal strings. `Decimal128` drops trailing zeros and `$inc`/`$sum` lose the scale, so `applySerialization` pads every money path last, from the schema's `moneyPath` list, with the document's own currency (products use the live shop currency). `toDecimalString` moves digits, never divides. A JSON number is refused with 422; more places than the currency has is refused with 422; rates (`taxRate`) stay numbers.
- **Not every aggregation is revived.** A lean read and `toJSON` hand back decimal text. An aggregation's
  output is whatever its pipeline shaped, so a pipeline that returns stored money row by row
  revives it with `stringifyDecimals`; the serializer pads it on the way out.

### From `build/mutation-testing-oom-case-study.md`

#### The fix

**A third note: `jest.spyOn` on a namespace import.** `jest.spyOn(port, 'fn')` after
`import * as port` has to redefine an export. swc makes exports non-configurable getters, so under
this config it throws `TypeError: Cannot redefine property: fn`, while the normal run passes.
Replace the module with `jest.mock` instead, keeping the real function as the default
implementation — `tests/support/ports.ts` explains the pattern, and
`src/modules/invoicing/tests/unit/render.test.ts` shows it.

### From `build/mutation-testing-running.md`

#### Why a run is slow — static mutants {#why-a-run-is-slow-static-mutants}

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 45, 'rankSpacing': 55}}}%%
flowchart TB
    subgraph Normal["NORMAL mutant — inside a function"]
        direction LR
        N1["mutate\nservices/cart.ts"] --> N2["run 3 covering tests"] --> N3["~0.2s"]
    end
    subgraph Static["STATIC mutant — runs at import"]
        direction LR
        S1["mutate\nmodels/users.ts schema"] --> S2["reload everything,\nrun ALL 991 tests"] --> S3["~33s each"]
    end
    Normal --> Cost["a minority of mutants are static\nbut cause most of the work"]
    Static --> Cost

    classDef good fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef bad fill:#fee2e2,stroke:#dc2626,color:#111827;
    classDef out fill:#fef3c7,stroke:#d97706,color:#111827;
    class N1,N2,N3 good;
    class S1,S2,S3 bad;
    class Cost out;
```

## Read next

- [Remedies for a return](./returns-remedies.md) — a deeper page of this module
- [Declining, closing and cancelling a return](./returns-statuses-and-cancellation.md) — a deeper page of this module
- [The withdrawal button and its deadlines](./returns-withdrawal.md) — a deeper page of this module
- [`orders`](./orders.md) — the withdrawal clock and the cancel a pre-dispatch withdrawal becomes
- [`delivery`](./delivery.md) — what has shipped, and the remainder a cancel marks
- [`payments`](./payments.md#refund-records) — the money side
- [`invoicing`](./invoicing.md) — the credit note a refund issues
