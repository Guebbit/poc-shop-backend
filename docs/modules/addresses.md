---
type: concept
audience: [developer]
---

# addresses

The address book, its own module so the cart's checkout can reach it without importing account.

::: tip At a glance
**Owns** — the address book: one document per user, entries keeping their own id (two addresses
can be identical in every field and still be different entries).
**Depends on** — nothing. [`users`](./users.md) reaches it only through the `personalData.erase`
hook its hard delete runs, never a service call.
**Breaks if you change** — [`cart`](./cart.md)'s checkout, the only sibling consumer of
`addressService.resolve`, for both the shipping and the billing address.
:::

## Its neighbourhood

<!-- module-graph:addresses:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    addresses["addresses<br/><i>this module</i>"]
    cart["cart"]

    cart --> addresses

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class cart core;
    class addresses centre;
```

<!-- module-graph:addresses:end -->

## The story

The address book is its own module, not part of [`account`](./account.md), so that it is a leaf.
`cart`'s checkout needs exactly one function from it, `addressService.resolve`. Had the book lived in
`account`, that arrow would close an `account ↔ cart` import cycle: `account`'s data export reads
`cart` for the shopping-basket section, and `cart` would read `account` back for the delivery
address.

`account` never needed `cart` to answer "who is this person". Keeping the data where the
dependency actually points — a leaf both can reach, that imports neither back — removes the
arrow instead of routing around it.

::: tip Shares a URL, not a folder
The routes sit at `/account/addresses`, the `account` prefix, though this module answers them. Two routers mounting `getAuth` under the same prefix would normally mean the JWT
verify, the user read and the membership read run twice for one request; `getAuth`
(`kernel/middlewares/authorizations.ts`) returns early once a caller is already resolved, so the
second router's mount costs nothing beyond the first.
:::

`users` is reached only the other way round: a hard-deleted account takes its address book with
it, through the `personalData.erase` hook this module declares and `users` runs inside the delete's
transaction — the same hook `cart`, `wishlist`, `payments` and `orders` each declare for their own
collection. An account inactive past `NODE_INACTIVE_MINIMISE_DAYS` loses its book too, through this
module's `personalData.minimise` hook: a saved address is re-entered on the next order, so it is the
first thing an idle account no longer needs ([why](orders.md#inactive-accounts-minimise-don-t-delete)).
Nothing here ever calls into `users`' service.

## The pipeline

One collection, six routes, one cross-cutting read.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 55}}}%%
flowchart LR
    G["GET /account/addresses"] --> B["the book"]
    A["POST /account/addresses"] --> B
    U["PUT /account/addresses/:id"] --> B
    PA["PATCH /account/addresses/:id"] --> B
    DF["PUT /account/addresses/:id/default"] --> B
    D["DELETE /account/addresses/:id"] --> B
    B -->|"addressService.resolve"| C["cart's checkout"]
    US["users"] -. "personalData.erase / minimise" .-> X["book deleted"]

    classDef entry fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef own fill:#ede9fe,stroke:#7c3aed,color:#111827;
    classDef peer fill:#dbeafe,stroke:#2563eb,color:#111827;
    class G,A,U,PA,DF,D entry;
    class B,X own;
    class C,US peer;
```

The one invariant worth seeing after any write: whenever the book is non-empty, exactly one entry
carries `default`. The repository (`repository.ts`), not the schema, maintains it — a
read-modify-write on the whole array, because "exactly one default" is a property of the list, not
of any one entry, and no single `$set`/`$pull` can demote the old holder, promote the new one and
prune a removed entry atomically in one operation. The one exception is the **add**: it is a single
update-pipeline write (`$concatArrays` of the demoted entries and the new one), because it also
carries the size cap.

**A book holds at most `NODE_ADDRESS_BOOK_MAX` entries** (20). A book is one document and its
entries are PII-encrypted, so one that grows without bound walks toward the 16 MB document limit
and breaks its owner's own writes (about 160 posts of 100 kB would do it). The cap is a condition
in the add's filter (`items.19` must not exist), which mongod evaluates while holding the document,
so a burst of concurrent adds cannot all see room: exactly the cap is stored and the rest answer
`409 ADDRESS_BOOK_LIMIT_REACHED`. The entry's text goes into the pipeline inside `$literal`, since a string
starting with `$` is a field path there.

`addressService.resolve(userId, addressId?)` answers three ways (an entry — the named one, or the
default — `undefined`, or `null`), and the distinction between the last two is deliberate: `undefined` means the caller keeps no addresses and named none (not required to
buy); `null` means they named an entry that is not theirs or does not exist. Checkout must refuse
the second case, not silently ship nowhere — collapsing the two would let a stale id downgrade to
"no address" instead of failing loudly.

`fullName`/`street`/`city`/`zip`/`country`/`phone` are stored AES-256-GCM under
`NODE_PII_ENCRYPTION_KEY` (`@infrastructure/security/pii-encryption`) — none of them is ever
queried on directly, so encrypting them costs no lookup capability. `repository.ts` is the one
place that encrypts (every write) and decrypts (every read) — `service.ts` and `cart`'s checkout
snapshot both see plaintext, never the stored ciphertext. See
[Secrets at rest](../understand/defences/crypto-and-secrets.md#secrets-at-rest).

## Moved here from the shared pages

What the shop said in the shared pages that is about this module. Each part names its source page, which now carries the text every tier shares.

### From `understand/security.md`

```
RateLimit-Policy: "global";q=100;w=60, "credentials-identity";q=10;w=900, "credentials-address";q=30;w=900, "credentials-block";q=100;w=900
RateLimit: "global";r=97;t=41, "credentials-identity";r=9;t=880, "credentials-address";r=29;t=880, "credentials-block";r=99;t=880
```

#### Identity- and block-keyed budgets — signup, password reset, the contact form

#### Mail to one mailbox — the victim's budget

### From `build/demo-profile.md`

The routes are unauthenticated on purpose. `npm run demo` binds loopback beside an in-memory database it created seconds earlier. [`npm run e2e:live`](shop.md#the-live-entry) has real services behind it, so it refuses to start unless `NODE_ENV` is `development` or `test`, `NODE_E2E_RUN` is set and `NODE_HOST` is a loopback address. No deployment mounts them: the code is outside `src/`, and `scenarios/run-server.ts` and `scenarios/run-live.ts` are the only callers that pass it.

None of them keeps an address book of its own seeding: staff and administrators do not shop, so
no persona above needs a billing address to check out. The second customer a two-customer journey
needs is `secondUser`, whose book holds one default entry. The orders in the dataset all belong to the
customer base; the operator, the staff and the owner own none.

### From `understand/data-retention.md`

#### The previous email after a change

The states are in [Proving an address](account.md#proving-an-address).

### From `understand/data-protection.md`

#### Data Protection

Any deployment serving people in the EU/EEA is in scope from its first signup: this processes
email, username, phone, postal addresses with names and phone numbers, IP addresses, user-agents,
order history, and payment metadata.

### From `understand/layers-quick-map.md`

#### Quick map

| Tier              | Folder                  | Main job                                                                                                                                                                                                                                                                    |
| ----------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain primitives | `src/domain-primitives` | our own pure code every tier may import, `domain/` included — one file each: `money.ts` (amounts), `time.ts` (the unit constants and the zone-calendar helpers), `lifecycle.ts` (the status table), `postal-address.ts` (the address PII field list); npm is all it imports |
| Scenarios         | `scenarios/`            | the demo records and the flow runner — outside `src/` entirely, see below                                                                                                                                                                                                   |

`account` took the same step, and then a second one: two namespaces behind one `index.ts`, not one
— `accountService` and `twoFactorService`. `export.ts` stays out of both on purpose (see the
barrel's own docblock), and the address book left entirely, as `@modules/addresses`. A single
object meant every caller of `accountService.login` was, to TypeScript, also coupled to 2FA;
splitting along file boundaries removes that coupling without adding new ones, since
neither group calls the other.

### From `understand/authorization.md`

### From `understand/idempotency.md`

### From `understand/write-methods.md`

#### Create → 201

- The body answered is the created resource itself ([Success Responses](../reference/responses.md)) — a checkout answers the order
  itself, an address write answers the address.

#### PUT — replace

| Kind                          | Examples               | Changed only by                       |
| ----------------------------- | ---------------------- | ------------------------------------- |
| a pointer owned by the parent | an address's `default` | `PUT /account/addresses/{id}/default` |

**A PUT with no body points at something.** When the URI is the whole statement, the body is
empty: `PUT /account/addresses/{id}/default` (this address is the default). Sent twice, nothing
changes — Shopify's `PUT …/addresses/{id}/default.json` is the same shape. A line of a parent
(a saved product, a cart line) is not this: it is written through the parent, see
[A line is written through its parent](cart.md#a-line-is-written-through-its-parent).

### From `understand/write-methods-conditional.md`

### From `understand/data-retention-accounts.md`

A banned account is minimised like any other: minimising drops data and deletes nothing, so a ban is no
reason to keep the address book.

### From `understand/defences/business-logic.md`

#### Who the server derives, and who the client supplies

### From `build/concurrency-testing.md`

#### `Promise.allSettled`, never `Promise.all`

The whole point of a race is that some participants lose, and **losing is the correct outcome**: nine of ten signups for one address must fail.

#### Two things that quietly make these tests worthless

### From `understand/defences/crypto-and-secrets.md`

#### Secrets at rest

| Attack                   | How it works                                                                  | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| PII at rest in plaintext | a database dump exposes names, addresses, phone numbers, not just credentials | An address-book entry's fullName/street/city/zip/country/phone, and a user's own phone, and the addresses and notes an order or invoice freezes (the row `_id` is in the associated data, so a field moved to another row fails its tag), are AES-256-GCM under a versioned key — same primitive as the row above, a different key (`NODE_PII_ENCRYPTION_KEY`) — `infrastructure/security/pii-encryption.ts`, `addresses/pii.ts`, `users/presenter.ts`, `orders/pii.ts`, `invoicing/pii.ts`, `delivery/pii.ts` (a shipment's copy of the address it went to) |

### From `understand/defences/human-and-social.md`

#### Human and social

Attacks on people, not code. The family every other page's controls route around: no amount of
token rotation helps when the user types their password into a convincing copy of your login page,
and no authorization model helps when support is talked into changing an email address.

### From `understand/defences/disclosure.md`

#### Logs and telemetry

### From `understand/defences/email.md`

#### How much mail

| Attack                       | How it works                                   | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Email bombing / resend abuse | unlimited resend endpoints                     | Two mechanisms, because they answer different things. `resetRequestLimiters` on `/reset` and `credentialLimiters` on the 2FA send route bound the attempts, and `mfaSendLimiter` bounds outbound CODES separately from guesses, since sending and guessing are different budgets — `account/rate-limits.ts`. But those limiters carry `skipSuccessfulRequests`: only a FAILURE spends the budget, which is right for a login guess and wrong for a button whose success publishes the mail. So each re-send also holds a per-account cooldown, returned as `resendAfter` (and as the 429's `retryAfter` inside it) so a client counts down rather than inventing its own — `account/services/verification.ts`, `account/services/two-factor-outcomes.ts`. A reset request and an email change are paced the same way per account: a reset inside the minute answers the same `200` and sends nothing (a `429` would tell a stranger which addresses have an account), an email change answers `429 EMAIL_CHANGE_TOO_SOON`. And every mail to one MAILBOX spends a long-window budget keyed on the canonical address (a `+tag` or a Gmail dot is not a new mailbox), so many accounts cannot aim signup, email changes and resets at one stranger — [Security](#mail-to-one-mailbox-—-the-victim-s-budget), `account/mail-budget.ts` |
| Spam via forms               | contact or invite features relay attacker text | See [Automation and abuse](../understand/defences/automation-and-abuse.md#accounts-and-content-at-scale) — the honeypot field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| SMS pumping                  | toll fraud through an SMS sending endpoint     | No surface: there is no SMS factor. See [The second factor](../understand/defences/authentication.md#the-second-factor) for why that is a deliberate absence.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

#### The address itself

| Attack                     | How it works                                                    | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unverified email at signup | the account is bound to an address the user does not own        | Enforced through the permission model: a fresh signup is an `unverified` audience, which grants no `checkout:Cart` — it cannot place an order or start a payment, so an unproven address never triggers order mail. The back-in-stock mail follows the same line: it goes only to a verified address, an unverified account gets the inbox row alone (`stock-alerts/service.ts#mailBuyer`). It becomes a `customer` the moment the mailbox is proven — by `POST /account/email-verification/confirm`, or by spending a password-reset token, which was delivered to that same address and nowhere else — `shared/rules/authorization-roles.yaml`, `kernel/middlewares/authorizations.ts#requirePermission`, `account/services/password-reset.ts#completePasswordReset`. |
| Pre-account-takeover       | the attacker registers the victim's address, who later links in | Closed on both sides: the squatted account cannot spend, AND the OAuth link path now demands a verified address of the account it links onto, not only of the provider — see [Federated login](../understand/defences/authentication.md#federated-login).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

### From `build/pairing-and-ports.md`

#### Reaching the stack from another device on the Wi-Fi

Set `NODE_HOST=0.0.0.0` in `.env`, so the API (and the Faro telemetry receiver, which a phone's
frontend posts to) publish to every interface rather than to loopback, then reach the host by its
LAN address. Nothing else follows it: Mongo, Redis, RabbitMQ and every dashboard (Grafana, Prometheus,
Umami, the Alloy UI, the docs) bind `127.0.0.1` in `compose.override.yaml`, hard-coded, because several
have no login at all and Grafana is an anonymous Admin.

### From `understand/defences/infrastructure.md`

#### The network and the platform

### From `understand/scaling.md`

#### Web copies and workers scale apart

A web copy publishes jobs and never consumes them; the **worker** (`src/worker.ts`, same image) takes
them off the broker. The two scale on their own numbers: more web copies for request traffic, more
workers for a backlog. A worker copy serves nothing to clients (`GET /livez` is its health check and
`/observability/metrics` the scrape, on `NODE_WORKER_PORT`), so it needs no balancer and no public address; it takes jobs from the same queues as its siblings
with no coordination between them. With no broker configured the web copy does the work inline and a
worker has nothing to take. → [RabbitMQ](../understand/rabbitmq.md#two-processes-one-image)

## Read next

- [`account`](./account.md) — shares the `/account` URL prefix and the frontend screen
- [`cart`](./cart.md) — the checkout that resolves a shipping address through this module
- [Adding & Removing a Module](../build/module-lifecycle.md) — the deletability procedure
- [Strategic DDD](../understand/strategic-ddd.md#_2-context-map-—-how-a-module-reaches-its-siblings) — why the address book left `account`
