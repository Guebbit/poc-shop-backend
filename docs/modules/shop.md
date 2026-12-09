---
type: concept
audience: [developer]
---

# shop

The shop itself: its time zone, where goods come back to, what it ships to, and the one currency it trades in.

::: tip At a glance
**Owns** — the shop itself: the time zone its days follow, the one currency it trades in, the
countries it ships to, where returned goods go and who pays the postage, and the backorder promise
in days. One public read, `GET /shop`. Who runs the site (legal name, address, VAT number) is
[`site`'s](./site.md#operator-identity), not the shop's.
**Depends on** — `site`, for the operator's postal address (the VAT country and the return
fallback) and phone (the shop tier reaches the core, never the reverse). Eight modules read it: `orders`, `products`, `cart`, `delivery`,
`invoicing`, `payments`, `returns` and `stats`.
**Breaks if you change** — the `Shop` wire shape, which the paired frontend reads once into its
shop store: price inputs and the address form's country list draw on it. The legal pages do not:
they read `GET /config`, so a project without the shop keeps them.
:::

## Its neighbourhood

<!-- module-graph:shop:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    shop["shop<br/><i>this module</i>"]
    cart["cart"]
    delivery["delivery"]
    inventory["inventory"]
    invoicing["invoicing"]
    orders["orders"]
    payments["payments"]
    products["products"]
    returns["returns"]
    shop_tasks["shop-tasks"]
    site["site"]
    stats["stats"]

    cart --> shop
    delivery --> shop
    inventory --> shop
    invoicing --> shop
    orders --> shop
    payments --> shop
    products --> shop
    returns --> shop
    shop_tasks --> shop
    stats --> shop
    shop --> site

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class cart,orders,products core;
    class delivery,inventory,invoicing,payments,returns,shop_tasks,stats supporting;
    class site generic;
    class shop centre;
```

<!-- module-graph:shop:end -->

## The story

**It exists because none of these settings is an order concept.** They sat in `orders` only so
that `invoicing`, `delivery` and `returns` — which import `orders` — could read them without a
cycle. That is a reason about the import graph, not about the business, and every new shop-wide
setting made `orders` more of a hub. Every commerce platform models the shop apart from its orders
(Shopify's `Shop`, Saleor's `shop` query, Medusa's Store module).

**Everything is read live, per call.** The readers (`shopCountry`, `shopTimezone`, `traderPhone`,
`shopCurrency`, `shipToCountries`, `returnAddress`, `returnPostagePayer`) ask the config slice on
every call, so a test varies a setting per case and a deployment corrects one with a restart.

**`GET /shop` publishes `minorUnits`**, the places of the shop currency (2 EUR, 0 JPY, 3 KWD). Amounts travel as decimal strings that carry their own scale, so the one client that has to know it up front is a price input that starts empty (`ProductCreate`); no ISO table lives in the client.

**The seller's identity is not here.** The Consumer Rights Directive (Art. 6(1)) wants the
trader's identity, address, phone and email before the contract, and the e-Commerce Directive (Art. 5) wants the VAT number, but any online service owes its provider identity, so
[`site`](./site.md#operator-identity) owns it and serves it on `GET /config` as `operator`.
The shop reads it: `shopCountry()` is the operator's country, and a return with no address of its
own falls back to the operator's. Not published: the bank-transfer details, which travel on each
order and stay with `payments`.

**`GET /shop` publishes `timeZone`** (an IANA name). The promised days (`releaseDate`,
`restockDate`, `agreedAt`, `expectedAt`) are sent and answered as plain `YYYY-MM-DD` days of this
calendar, so a screen never needs it to print one; it is there for a screen that has to name the
calendar. Google AIP-142 and Zalando's guidelines both want a calendar day as a `date`, with an
IANA zone named beside it.

**Required at boot.** The time zone, the operator's identity (`NODE_LEGAL_NAME`, `_STREET`, `_CITY`, `_ZIP`,
`_COUNTRY`) and its phone, which `site` leaves optional
(the withdrawal form's "To" row prints it; CRD Art. 6(1)(c), Directive 2011/83/EU as amended). A
project without this module boots with no phone. The return address stays optional: one that is
only partly set reads as none and falls back to the operator's postal address, rather than telling
a customer to post a parcel to "Via Roma, ".

**One currency, no per-product override.** `NODE_DEFAULT_CURRENCY` is read here and nowhere else.
A shop that ever needs a second currency needs a real design, not several modules quietly reading
the same variable.

## Configuration

These settings are deploy-time env on purpose: a correction is a restart, not an admin screen. Commerce platforms keep them in a database; this boilerplate declines to become one.

| Variable                                             | Meaning                                                                                                                                                                                                |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NODE_LEGAL_*`                                       | The operator's identity, owned by [`site`](./site.md#operator-identity); the shop requires its name, address, country and `NODE_LEGAL_PHONE` at boot and reads `NODE_LEGAL_COUNTRY` as the VAT country |
| `NODE_SHOP_TIMEZONE`                                 | The IANA zone whose calendar numbering series and reports follow                                                                                                                                       |
| `NODE_RETURN_ADDRESS_*`, `NODE_RETURN_POSTAGE_PAYER` | Where returns go (default: the operator's postal address; the country is a two-letter code, upper-cased at boot) and who pays the postage                                                              |
| `NODE_SHIP_TO_COUNTRIES`                             | Countries a physical order ships to, ISO 3166-1 alpha-2 in any case, upper-cased at boot (default: the operator's country)                                                                             |
| `NODE_DEFAULT_CURRENCY`                              | The one ISO-4217 currency, `EUR` by default; an unknown code is refused                                                                                                                                |

## Why `GET /shop` is not in `GET /config` {#not-in-config}

`GET /shop` is **not** in the public config answer. The shop is removable, and a core answer may not reach it, so the client asks for both in parallel. That is why the operator's legal identity is in `GET /config` and not on `/shop`: a project without the shop still prints it.

## Moved here from the shared pages

What the shop said in the shared pages that is about this module. Each part names its source page, which now carries the text every tier shares.

### From `understand/security.md`

#### Auth architecture (current backend pattern)

A deployment runs one of two session modes, picked by `NODE_SESSION_MODE` and explained in
[Two ways to stay signed in](../understand/sessions.md). The default, `jwt`, is a **split-token model**.

Full detail: [Auth architecture (current backend pattern)](../understand/security-auth.md).

#### Where token verification happens

- **Access token verification**: `getAuth` middleware reads the Bearer token from `Authorization` and verifies JWT signature/expiry with `verifyAccessToken`.

#### A bad bearer on a public page

A bearer is a credential the client chose to present, so a bad one is told so, never quietly
served as a guest (RFC 6750 §3.1; the same rule `sk_` keys already had). `getAuth` answers a
bearer that names no live session — bad signature, expired, revoked, a user who no longer exists —
with `401` and `WWW-Authenticate: Bearer error="invalid_token"`, and an idle staff session with
`401 SESSION_IDLE`. On `invalid_token` the client refreshes and retries as the same person; if the refresh fails
it falls back to a guest by itself. On `SESSION_IDLE` it tells the user and carries on as a guest.

#### What a refused credential leaves behind

A bad credential is recorded one of two ways, by whether somebody could have sent it by accident.

So the operator's incident feed does not list 401s: a customer's expired tab and an anonymous
`GET` are routine, and a row each would be a write any caller chooses to make. Find them in the
audit log stream (`log_type: audit`, `event.name: security.unauthorized`).
See [Audit events](../operate/winston.md#audit-events).

Full detail: [Where token verification happens](../understand/security-auth.md).

Full detail: [Signing-key rotation](account.md#signing-keys).

#### Machine-to-machine credentials

A JWT proves a PERSON signed in; a partner integration or a webhook consumer calling back into the
API has no person behind it, and handing it a person's password would put every request in the
audit trail under that person's name while carrying their whole reach. `api-keys` is the answer: a
revocable, opaque credential a person MINTS, scoped to a subset of their own permissions.

Full detail: [Machine-to-machine credentials](../understand/security-m2m.md).

#### Login → auth → refresh request flow

The `jwt` mode flow. `cookie` mode has no refresh step: the cookie authenticates every request, and the diagram is on [its own page](../understand/sessions.md#cookie-mode-one-random-id).

Full detail: [Login → auth → refresh request flow](../understand/security-auth.md).

#### Two-factor authentication

The attacker's side of the second factor. The registry's shape, the enrollment state machine and
what a user document carries are on
[Two-factor authentication](account-two-factor.md).

#### The challenge is a claim check, not a code

The single most misread part of the flow. `POST /account/login` cannot mint a session yet but must
not hold the half-finished login in memory, so it hands the browser a signed note naming the
attempt. The **code** is the separate secret, and where it comes from is what a method decides.

#### The controls, and which attack each one answers

- **Enrollment is two steps, per method.** `POST /account/2fa/methods/{method}/setup` arms nothing;
  only `.../confirm`, given a code the caller demonstrably received, sets `enrolledAt`.

#### OAuth and the second factor

`GET /account/oauth/{provider}/callback` checks `twoFactorEnabledAt` the way `postLogin` does: an
account with an armed factor gets the login challenge instead of a session, so 2FA guards every
way in, not the password path alone. See [OAuth](account-oauth.md) for that path's own
defences.

Full detail: [Two-factor authentication](../understand/security-two-factor.md).

The test suites raise the budgets — the global one to 100000 and each auth budget to 10000 — see `tests/support/setup-environment.ts`.

They are two budgets and not one because they bound different costs — `NODE_MFA_CHALLENGE_MAX`
caps GUESSES, `NODE_MFA_SEND_MAX` caps outbound mail — and sharing them would let a caller who
typed three wrong codes lose the ability to be sent a right one.

**What a key over its limit costs.** Three reads per refused request (the key, its minter, the
minter's roles), because the limiter runs after the credential is resolved; at most one stamp of
the key's `lastUsedAt` a minute and one of the minter's activity a day; one stored audit row per
key and window (`audited: first`), the first refusal; every other refusal is an audit log line and
a count in `rate_limit_refusals_total`. The credential budgets above store every refusal.

#### Response headers

Every response that passed a budget carries it in the current IETF draft's syntax
([`draft-ietf-httpapi-ratelimit-headers`](https://datatracker.ietf.org/doc/draft-ietf-httpapi-ratelimit-headers/)).
One named item per budget the request went through, so a login shows the global brake plus up to
four credential budgets (the per-account one is skipped on a familiar device; the device one counts
only a forged or stale device cookie):

**`signupLimiters` and `resetRequestLimiters` replace `credentialLimiters` on their routes**, not
add to it. `credentialLimiters`' `skipSuccessfulRequests` spends nothing on a successful signup
(a Sybil account) or a successful reset request (`postResetRequest` always answers 200, to avoid
revealing whether an account exists) — exactly the requests these routes exist to bound. Both are
shaped like `submissionLimiter` instead: every request spends the budget, success or failure.

**One budget on the canonical mailbox, used by every flow that mails** (`account/mail-budget.ts`):

#### Why the metrics endpoint has its own credential

`/observability/metrics` cannot use the bearer token the other observability routes check
`read:ObservabilitySnapshot` on: it is scraped by Prometheus, which has no way to log in, refresh
a token or hold a session. What Prometheus does
support is a static bearer credential in its `scrape_configs`, so that is the credential here.

Full detail: [Why the metrics endpoint has its own credential](../understand/security-decisions.md).

#### Why the SSE endpoints authenticate by cookie

`EventSource` — the only way a browser consumes SSE — **cannot set request headers**. That is a
limitation of the browser API, not an oversight, so `isAuth`, which reads `Authorization: Bearer`,
can never be satisfied by an SSE connection.

Full detail: [Why the SSE endpoints authenticate by cookie](../understand/security-decisions.md).

#### Read next

- [Request Flow](../understand/request-flow.md)
- [api-keys](api-keys.md) — machine-to-machine credentials, in full
- [Sessions](account-sessions.md) — the token mechanics, and the freshness claims
- [Two-factor authentication](account-two-factor.md) — the registry and its state machine
- [OAuth](account-oauth.md) — the provider port and the CSRF handshake
- [Winston & Audit Logs](../operate/winston.md)
- [API overview](../build/api-contracts.md#rest-patterns-used-here)
- [Data Protection](../understand/data-protection.md) — what personal data this stores, under what
  lawful basis, and the subject-request and breach runbooks

### From `build/demo-profile.md`

#### Start the frontend

A demo on another port (`NODE_PORT=3101`) needs `VITE_API_URL` changed to match. The sign-in accounts are in [The named accounts](#the-named-accounts).

#### Who it is for

**The paired frontend, mostly.** `boilerplate-vue-frontend`'s dev server and its default e2e suite run against this profile instead of a hand-written mock of this API — its shard runner boots one instance per shard (ports 3101+), so four Cypress processes each own a private universe. That is the deal the two repos struck when the frontend retired its MSW layer: one implementation of the behaviour, served by the code that owns it, with determinism coming from the seeds rather than from an imitation. See the frontend's `docs/build/demo-profile.md` for its half of the story, and [Testing & Docs](../build/testing-and-docs.md) for what the pairing catches.

Two values the paired e2e suite needs from the demo backend, both set in `scenarios/run-server.ts` or by whoever boots it:

Not mounted at all in an app built without the extension — every route 404s, same as a path
that does not exist.

Two things it needs from the SSRF guard and the mailer live next to it as [test doubles](../build/test-doubles.md): the `outbox` mail transport behind `GET /__test/emails`, and the webhook sink's exempt origin (`NODE_WEBHOOK_DEMO_SINK_URL`, port included).

#### Bodies and status codes

```
→ { "scenario": "shop" }        // or omit the body entirely for the same default
← 204, no body

→ { "scenario": "not-a-real-name" }
← 400 problem+json, errors[0].message: unknown scenario: "not-a-real-name"

→ { "scenario": 42 }            // not even a string
← 400 problem+json, errors[0].message: unknown scenario: 42
```

A build failure mid-restore answers a `500` problem document with the real cause only in the
server log, never the response — the same reasoning as every other unhandled failure this API
answers. Every lever refuses in the API's own [problem details](../reference/errors.md#problem-details).

`GET /__test/emails`:

```
← 200 { "emails": [] }                          // nothing sent since the last restore
← 200 { "emails": [{ "to": "...", "subject": "...", "...": "..." }] }
```

#### The named accounts

Who they are, what they hold and the state they start in is `shared/scenarios/personas.yaml`, merged
by `npm run regenerate` from `shared/scenarios/personas.root.yaml` and each module's `personas.yaml`; their
ids live in `scenarios/accounts.ts` — outside `src/` entirely, like every other scenario file, even
though `users` owns the record. Four of them are the owner and the ordinary customer, plus one per
tenant role worth trying on its own.

Their logins, roles and starting state (`admin`, `user`, `editor`, `moderator`) are entries of
`accounts` in `shared/scenarios/personas.yaml`.

Note what is deliberately **not** shared: the account records. A sibling gets the handle it needs to
name a person without taking on the shape of a user.

::: warning Two things not to change
**The credentials must stay fixed.** A human reads them off a page and types them into a login form,
and the paired frontend's e2e reads them from the scenario description. Everything else about the
dataset can move; these are the part a person types. Each password is overridable —
`NODE_SEED_ADMIN_PASSWORD` for the owner, `NODE_SEED_USER_PASSWORD`, `NODE_SEED_EDITOR_PASSWORD`,
`NODE_SEED_MODERATOR_PASSWORD`, and one per persona and staff account (below).

Every staff login also carries an authenticator app (a staff role grants nothing without one), all
armed with the same `NODE_SEED_STAFF_TOTP_SECRET`. The login asks a code on top of the password; the
scenario description publishes the secret beside each staff login as `totpSecret`, so a journey
computes the code instead of keeping a copy.

**The password is stored plaintext on purpose.** `userSchema`'s pre-save hook hashes it on the way
in, so a hash written there would drift from that hook and lose its plaintext. It never reaches a
response — `password` is `select: false` and the user transform omits it — which is why
`scenarios/subjects.ts` and `@scenarios/accounts` state these credentials as literals rather than
reading them back off a serialized user.
:::

#### The persona accounts

Five more customers, each in one state a journey starts from. They are written straight to the
collection (`scenarios/users.ts`), because reaching the state through the API needs a mail or a
code the seeder never reads. Each password is `NODE_SEED_<NAME>_PASSWORD`.

Their logins, roles and starting state (`unverified`, `twoFactor`, `pendingEmail`, `banned`,
`secondUser`) are entries of `accounts` in `shared/scenarios/personas.yaml`.

The banned persona is separate from `marcus`, whom the shop flow bans through the API so the audit
trail records it. The persona exists so `blank` carries one too.

#### The staff accounts

Four more logins, each holding exactly one role. Three are tenant roles (the warehouse is the
shop module's own account, in `src/modules/shop/personas.yaml`, with its id in `scenarios/shop.ts`); the operator holds a
platform role only, with no tenant membership, so it holds none of a tenant's keys. Each password is
`NODE_SEED_<NAME>_PASSWORD`.

Their logins, roles and starting state (`manager`, `warehouse`, `support`, `operator`) are entries of
`accounts` in `shared/scenarios/personas.yaml`.

Why once, and why a copy:

The same `buildScenario` runs behind `npm run scenario:apply` against a real database, which boots
the application in-process for exactly this reason. It skips a database that already holds
data unless `--reset` is given: seeding on top of a shop that already has a past would give it a
second one. A `running` note is the exception (it rebuilds), and `leases` rows and the note itself
do not count as data. A database holding only a `done` note is skipped, never seeded: the note says a seed ran. What it does with each starting state is in the table below, and the seed note's rules follow it.

The seeder keeps a note in its own collection, `seed_marker`: `running` before its first write,
`done` as its very last. That is how it tells its own crashed seed from a real database. Emptiness
ignores the note and cron's `leases` rows (cron writes one every minute and does not wait for the
app), so neither blocks the first seed.

`running` at boot means the last seed died: one seeder runs per database and the container restarts
seconds after a crash. The rebuild is the whole `--reset` branch, rate-limit counters included, and
it keeps the note, so a death mid-wipe is recognised next boot. A seed that always crashes ends the
container as `Exited (1)` after `on-failure:5`, with the error in its log. A skip exits 0 on
purpose: the compose `app` command runs the seed before the server. Your own data is never wiped
without the note proving the seeder started that database, or `--reset`. After pulling seed
changes, run `npm run scenario:apply:reset`.

#### The scenario registries are generated

Nothing central lists the shop. Each file declares what it is, and `npm run regenerate`
(a step of `npm run regenerate`, held by `npm run check`) collects them:

#### The live entry

`npm run e2e:live` (`scenarios/run-live.ts`) is the demo's reset on top of the real stack: real Mongo,
Redis and RabbitMQ, the mail going out by SMTP, a worker (`e2e:worker`) beside it. It exists so the
frontend's live run resets with one request instead of a process that boots the app and drives the
shop's history again for every spec.

It boots like `src/main.ts` and mounts the same control surface through the same extension as `npm run demo`
(`scenarios/support/demo.ts`). It differs in what it keeps and what it adds:

The antibot run keeps `scenario:apply:reset` as its reset: its backend boots with a login budget of 6,
which the build inside the process could not run under.

#### The s3 rig

```sh
bash docker/e2e-media-rig.sh     # the five image specs; E2E_SPEC=<glob> picks others
```

Use it when a change touches the image store, the edge, the bucket or an image URL. It takes the live
stack's ports, so run it alone. Its containers are `boilerplate-e2e-*`, labelled `crew=boilerplate`, and
removed on exit.

#### Read next

- [Getting Started](../build/run-locally.md#which-database-am-i-looking-at)
- [Test doubles](../build/test-doubles.md)
- [Flow runner](../build/flow-runner.md)

### From `understand/data-retention.md`

#### Inactive accounts: minimise, don't delete

Full detail: [Inactive accounts: minimise, don't delete](../understand/data-retention-accounts.md#inactive-accounts-minimise-don-t-delete).

#### Self-deletion: a grace under one month

`DELETE /account` does not delete anything at once, and it does not wait for a click either. It
**locks** the account now and **erases** it later, at a date it states in the answer. The big players
do the same (Microsoft Graph keeps a deleted user restorable for 30 days, Google Workspace 20, Discord
about 14); a hijacked session or a mistake is undone before anything is lost.

Full detail: [Self-deletion: a grace under one month](../understand/data-retention-accounts.md#self-deletion-a-grace-under-one-month).

- **Who clears it:** the nightly `reap:previous-emails` job, under its own lease.
  It unsets `previousEmail` on every account that holds one and has no live undo token.
- **Why that test:** the link's own expiry is the window, so the clock is the one the user was told.
  A link that was spent or revoked ends the window early, and the same test catches that too.
- **The undo itself** still clears it at once; the sweep only covers the case nobody undid.

Full detail: [Free text on holds](../understand/data-retention-holds.md#free-text-on-holds).

Full detail: [The purchase hold](../understand/data-retention-holds.md#the-purchase-hold).

#### Backups and erasure

A backup is a copy of everything, kept for as long as the keep knobs say (24 hourly, 7 daily, 4 weekly,
6 monthly by default, so up to about six months). It therefore holds accounts that were erased _after_
the snapshot was taken.

The ledger is a layer of one design, not a rival of the standards: a deletion concept (this page,
ISO/IEC 27555), a ledger that outlives the backups, a quarantine restore (SDM Baustein 60, M60.S10:
erase again **immediately, before use**) and a restoration log (ISO/IEC 27701). The earlier
`auditlogs` and Loki sources are no longer-lived than the backups (180 days and 7 by default), which is why
they are only the fallback for a lost host together with a lost newest snapshot.

**Deletion locks.** The ledger also records `scheduled` (with the promised `purgeAt`, stored so a
changed grace setting cannot move it) and `canceled`. After a restore the latest event per account wins:
`erased` always erases again; otherwise `scheduled` locks the account at the stored date and `canceled`
clears the lock (even a passed one); cancel, then ask again, stays scheduled. So the purge job never erases
an account its owner kept, and an erasure asked for after the backup is not lost.

**What would change this:** the EDPB's promised backup guidance, if it requires purging inside
backups; the shop starting to hold Art. 9 data (SDM then asks for correction runs on the backups);
a deployment with a single backup copy (the newest snapshot is the ledger's off-host copy).

### From `understand/outbox.md`

#### Where the code is

No new queue, no new dependency. The relay hands rows to the same in-process bus every module
already subscribes to. Before it does, it checks the row against the event's schema in the
`domain-events` section of `asyncapi.yaml` (see [Domain events](../build/asyncapi-workflow.md#domain-events)):
a name the contract does not declare, or a payload that fails its schema, fails the dispatch like a
throwing consumer would, so the row is retried and then parked `dead`. An unknown field is dropped,
not refused. No broker is involved: nothing here crosses a process boundary that was not already
crossed by `webhooks`' own queue.

#### Customer mail

**A customer mail that tells of a committed fact is sent from a listener on an outbox event.** The
module that owns the fact writes the event in the act's transaction, and the same module listens to
it and sends. The full list of mails, with the trigger of each, is
[Mails we send](../understand/email-and-rendering.md#mails-we-send); this page only says which way each one is sent.

**Sent inline, after the commit (the exceptions).** These have no event to hang off, or answer a
request the caller is waiting on, so the service sends them itself:

Why: a listener covers every path that announces the fact (a request, a sweep, a recovery job), and
a crash between the commit and the send no longer loses the mail. The rules that come with it:

#### Read next

- [Events & Logging](../understand/events-and-logging.md)
- [Idempotency](../understand/idempotency.md)
- [RabbitMQ](../understand/rabbitmq.md)

### From `understand/data-protection.md`

#### Sub-processor list

No row for HIBP: only the first 5 hex characters of the password's SHA-1 leave the server, which
identifies no one. No row for the sign-in providers (Google, GitHub): the person picks one to sign
in with, and the provider is their own controller, not ours to sign a DPA with.

Audit rows that name an erased person (`actorUserId`, or `subjectId` on a staff read) are not
erased with the account: `audit-logs` has no erase hook, and they expire with the log window
(`NODE_AUDIT_RETENTION_DAYS`). That is the accountability ground (Art. 5(2), 17(3)(e)): the operator
must be able to show who accessed personal data, also after the person is gone.

**Scoping the incident** — the queries that establish who and what, all already indexed for
exactly this:

| Variable                           | What it governs                                                                   |
| ---------------------------------- | --------------------------------------------------------------------------------- |
| `NODE_ACCOUNT_DELETION_GRACE_DAYS` | Deletion grace: [data retention](orders.md#self-deletion-a-grace-under-one-month) |

### From `understand/layers-quick-map.md`

#### `scenarios/` — outside the tiers, one direction only

See [The Flow Runner](../build/flow-runner.md) and [Data](../reference/data.md#the-demo-records)
for what actually lives there.

#### When `service.ts` becomes `services/`

This is a size rule, not an architectural one, and nothing above the layer changes: controllers
still import `../services`, the module barrel exports one `<domain>Service` holding every operation
the module offers, and the tier rules are untouched. An operation is published once, on that
object, and never again by name: the object is the menu, and it is the seam a test spies on. What
stays a named export is what is not an operation: constants, types, error classes, events, email
builders and pure domain rules. It is written down because the alternative is worse in both directions — a
1,200-line `service.ts` nobody wants to open, or a split that feels like breaking the convention
and so gets done furtively. `account` is the one exception to "one `<domain>Service`" — see below
for why.

One of those files is usually internal — here `view.ts`, whose helpers the others share and no
caller asks for by name. Export its **types** from the barrel, not its helpers.

`tokens.ts` is the one worth reading for the reason a
split like this pays off in the first place:
what makes a one-time token live — right type, not expired — is one function there, because a flow
that forgot the expiry comparison would ship a link that worked forever.
`local/no-persistence-imports` is what stops a controller reaching the `verificationtokens`
repository to re-derive it.

`locales` is another, and it carries the constraint worth knowing before a split like it: its rules
answer with a rejection, not a verdict, so they stay in `services/` and the pure ones have nowhere
below it to go. `keys.ts` is where they live instead — the internal file, in
`view.ts`'s role.

| File              | What is in it                                                         |
| ----------------- | --------------------------------------------------------------------- |
| `keys.ts`         | the rules a key must pass to be stored and rendered (internal)        |
| `capabilities.ts` | which languages the deployment offers, static tier and dynamic merged |
| `languages.ts`    | registering, editing and removing a language                          |
| `entries.ts`      | one language's rows: the editing page, the writes and the bulk import |
| `messages.ts`     | the two reads that hand out stored copy                               |

#### And `domain/`, if the module has rules

A module may also carry `domain/` — pure business rules, lint-guaranteed free of Express, Mongoose
and every tier. About half the modules have one; the rest do not, and that is the correct state rather than a gap.
[Domain Layer](../understand/domain-layer.md) is the full page: what earns a place there, the
verdict-not-rejection shape, and when a module should instead go to full tactical DDD.

A module may also carry module-owned declarations, each named for what it is: `audit.ts` (the actions it emits), `metrics.ts` (its Prometheus counters), `events.ts` (its
domain events) and `locales/` (its copy, in every language it ships). None of these is enumerated
anywhere central — `audit.ts` and `metrics.ts` register or augment themselves, `events.ts` holds the names of its events (their payloads are `asyncapi.domain-events.yaml`), while
`locales` is declared in the manifest so the i18n boot can walk the registry without naming a
domain. A module's slice of the demo records lives in `scenarios/<name>.ts` instead, deliberately
outside this list — see [Data](../reference/data.md#the-demo-records).

A module carries one of these only when it has something to declare, so they are not a per-module
tax: most modules carry some subset of them, and some carry only one or two (`observability` has just `audit.ts` and `metrics.ts`). Collapsing them
into central registries would trade that for a file every domain must edit.

A module does not have to serve HTTP. `mounts` is optional on the manifest and each entry
carries its `basePath` and router as a pair, so a domain that owns a collection and no URL is
a first-class entry rather than a special case. `access` is the example: it owns the tenant and
membership collections, but nothing in the boilerplate creates a tenant or grants a role over the
wire, so there is no URL of its own to mount — `account`, `api-keys` and `users` reach it only
through its barrel. `app/routes.ts` mounts a module only when it declares both, so a router without a mount point (or
the reverse) is skipped at runtime rather than rejected by the type.

The `jobs/` row is the interesting one. Leaving a mechanism directory answered _which tier_ owns it —
expiring a refresh token is `account`'s business, not the substrate's. Landing in `services/`
answers _where in the module_, under the
rule [Modules](../understand/modules.md#what-a-module-contains) states: a module root holds the manifest, the
barrel, the contract files, the single-file layers and the self-registering slots, and everything
else goes in a folder named for what it holds. A scheduled job is behaviour, so it sits with the
rest of the module's behaviour.

Note what is **not** in that table: no `totals.ts`, no shared pricing, no "utils". The substrate
holds no business rule, however many modules want one — see the `infrastructure` / `kernel` line in
[Modules](../understand/modules.md).

### From `understand/email-and-rendering.md`

#### Email & PDF Rendering

The boilerplate ships two "outbound rendering" examples that are easy to forget about because they sit outside the request/response loop:

Both are optional: they only activate when the relevant env vars / browser binary are configured.

#### SMTP configuration

Every send is wrapped in an OTel span (`withSpan`) so failures show up in [Tempo](../operate/tempo.md) alongside the request that triggered them.

#### Read next

- [Runtime](../understand/runtime.md)
- [Security](../understand/security.md) — password reset flow ties in here
- [OpenTelemetry](../operate/opentelemetry.md) — SMTP/Puppeteer calls appear as spans

### From `understand/authorization.md`

#### Everyone is a customer first

**Every signed-in account is a customer, staff included.** A request's _audience_ is computed, never
stored or granted, and unioned with the one staff role the account may hold:

**The staff role is the one part that can be switched off.** It contributes nothing while the
account has no authenticator app armed, so an account that holds `admin` and no app is a customer
that can enrol. See
[Staff need an authenticator app](account-two-factor.md#staff-need-an-authenticator-app).

#### Protecting people

A rule says _what kind_ of thing you may touch. It does not say _whose_. Without a second rule, a
support agent who holds `update:User` may edit the administrator's account, which is a
privilege escalation with extra steps. So one permission, `assign:Role`, protects people.

Full detail: [Protecting people](../understand/authorization-people.md).

#### Read next

- [Authorization: the model](../understand/authorization-model.md): the permission model in full.
- [Two ways to stay signed in](../understand/sessions.md)
- [Security](../understand/security.md)

### From `understand/idempotency.md`

It is stored as a keyed digest, never a bare hash: `POST /signup` bodies carry the plaintext
password. See [Pseudonymised identifiers](../understand/security.md#pseudonymised-identifiers).

#### Which id to send {#which-id}

The memory belongs to the account, not to the API key: everything that signs in as one person, all their sessions and API keys, is one caller.
Two programs of one person that both send `job-42` collide:

They are mounted with `requireIdempotencyKey({ operation, subjectParam })`, which changes three
things against an ordinary keyed route:

### From `understand/write-methods-post.md`

#### A child created under its parent

A **child** with a life of its own (an id, a status, actions of its own) may be created at
`POST /parent/{id}/children` with no `GET` on that path (it answers 405 with `Allow: OPTIONS, POST`), when:

1. each child has its own `GET` by id;
2. all of a parent's children come back from one **named read**;
3. the POST's `description` names that read.

Why: Solidus (the reference for API shape) creates under the parent with no index, and Shopify's
current API reads children through the parent. AIP-121 says a resource "must support List"; a list
here is a small additive change the day a real caller asks for one. A **line** (above) differs: it
has no id or read of its own.

#### An action whose target state is already reached

`POST …/enable` on an enabled subscription, `POST …/disable` on a disabled one: **409**, with
`<RESOURCE>_ALREADY_<STATE>` (`WEBHOOK_SUBSCRIPTION_ALREADY_ENABLED`) and a plain message. Not
200, because an action may carry an effect a repeat must not re-run (enabling resets the failure
streak). Not 400, which Google's [AIP-216](https://google.aip.dev/216) uses: the lifecycle rule is
"a refusal that depends on the current state is 409 + code" (RFC 9110 §15.5.10). A `DELETE` is
not this refusal: see [DELETE — remove](../understand/write-methods.md#delete-—-remove).

#### An item write has an item read

A resource that can be changed by id can be read by id. Without `GET /x/{id}` a detail or edit page
has to find its record in a list: past the page size it never finds it, and it cannot tell "gone"
from "not loaded". The read is scoped like the list's rows (a row the caller may not see is a 404,
never a 403 that confirms it exists), and answers the same shape the list rows carry. Webhook
subscriptions are the example: `GET /webhooks/subscriptions/{id}`.

### From `understand/write-methods.md`

#### An action whose target state is already reached

`POST …/enable` on an enabled subscription, `POST …/disable` on a disabled one: **409**, with
`<RESOURCE>_ALREADY_<STATE>` (`WEBHOOK_SUBSCRIPTION_ALREADY_ENABLED`) and a plain message. Not
200, because an action may carry an effect a repeat must not re-run (enabling resets the failure
streak). Not 400, which Google's [AIP-216](https://google.aip.dev/216) uses: the lifecycle rule is

#### An item write has an item read

A resource that can be changed by id can be read by id. Without `GET /x/{id}` a detail or edit page
has to find its record in a list: past the page size it never finds it, and it cannot tell "gone"
from "not loaded". The read is scoped like the list's rows (a row the caller may not see is a 404,
never a 403 that confirms it exists), and answers the same shape the list rows carry. Webhook

**A server may transform.** RFC 9110 lets the stored state differ from the body. No route does
today: the one that did, an email held as `pendingEmail` until proven, is its own door now
(`POST /account/email-change`), so `PUT /account` stores exactly what it is sent.

#### Empty, `null`, omitted

One exception: permission rule conditions on the session answers (a sign-in, `GET /account`, a
refresh). A permission rule's conditions are a query, not a value; `null` there is the operand "has no
value", and the only form allowed is `{ deletedAt: null }`. The client never evaluates a condition
(`can()` takes a type name only); the rule travels as the server holds it. Any other `null`, and any
other response carrying the same shape, is still refused.

### From `understand/write-methods-conditional.md`

The role door (`POST /users/{id}/assign-role`, `/revoke-role`) is not in that column: a POST is a
state change with its own 409, not an overwrite, so two callers naming different roles both succeed
and the last write wins. It still moves the row's `editRevision`, so an edit holding an older tag is
refused.

A language's entries are fenced on a second counter of the same row, its `revision` (what clients
re-fetch on). One counter per language, not per app: both lists, the one app's and the all-apps one
the export reads, answer it as the version of their `ETag`, so the tag of the export is the tag of
the import. The cost is one retry: a write to app X refuses an open import into app Y once, and
that is safe, where a per-app counter could not describe the all-apps list at all.

- **The imports take it.** `PUT` and `PATCH /locales/{locale}/apps/{app}/entries` send the tag of a
  list read as `If-Match`; a language whose `revision` moved since is a 412 and nothing is written.
  An import that would change nothing is checked too (RFC 9110 §13.1.1 evaluates the condition
  before the method). The `PATCH` answers the new tag.
- **The single-entry writes do not take it**, as the edit of one string is not an overwrite of a
  list. They move the same counter, and the row and the bump are one transaction, so an import
  cannot land between the two and pass a fence that has not moved yet.
- **An import's check and its bump are inside its own transaction** too: the fence is a read of
  the language row, so a bump that lands afterwards conflicts with the import's own and re-runs
  the whole attempt against the new counter.
- **Using a page's tag on the import URL is a house convention** (`if-match-edit-version`): the
  tag came from a GET with a query, the import has none. The client strips the query when it files
  a tag, and sends the all-apps list's tag explicitly on an import.

### From `understand/security-decisions.md`

#### Security: smaller decisions

| Decision                                                                                            |
| --------------------------------------------------------------------------------------------------- |
| [Why the metrics endpoint has its own credential](#why-the-metrics-endpoint-has-its-own-credential) |
| [Why the SSE endpoints authenticate by cookie](#why-the-sse-endpoints-authenticate-by-cookie)       |

#### Why the metrics endpoint has its own credential

`/observability/metrics` cannot use the bearer token the other observability routes check
`read:ObservabilitySnapshot` on: it is scraped by Prometheus, which has no way to log in, refresh
a token or hold a session. What Prometheus does
support is a static bearer credential in its `scrape_configs`, so that is the credential here.

Left open, the endpoint is free reconnaissance: request volumes, error rates, latency percentiles,
in-flight counts, login success/failure counters, process uptime and heap. None of it is user data;
all of it is a map of how the service behaves and when it is weakest.

::: warning Deny by default
An unauthenticated metrics endpoint is not a state to arrive at by forgetting a variable, so an
unset `NODE_METRICS_TOKEN` denies rather than opens. The shipped `.env-example` and compose config
both set it, so the stack works out of the box — change it, like any other secret, before it faces
anything.
:::

Every guard follows it: no credentials at all is 401 even on the most tightly keyed route, and a
verified caller who does not hold the rule is 403. The same rule decides what the auth resolver
does with a token whose user no longer exists — it resolves `undefined` rather than rejecting, so
a deleted account gets the same 401 as a bad token, so the answer never tells a caller whether an
account exists.

Every 401 carries a `WWW-Authenticate` challenge (RFC 9110 §15.5.2): `rejectResponse` adds
`Bearer realm="api"` by default, and a guard that knows more sets its own first
(`error="invalid_token"` for an `sk_` key or a bad bearer, `error="insufficient_user_authentication"` for a
step-up). The app's own clients read `errors[].code` and never the header. A failed human check
is not a 401: it is a 403 `ANTIBOT_VERIFICATION_FAILED`, so no client reads it as a logout. See
[Error Responses](../reference/errors.md#headers-on-an-error).

An [api-key](../understand/security.md#machine-to-machine-credentials) follows the same rule from a third direction: it IS
a credential, so a route it holds no permission for is 403 like any other refusal — including a
route that asks a platform-scope rule, which it is refused outright rather than merely never granted, since a
tenant-scoped credential can never reach one by construction.

#### Why the SSE endpoints authenticate by cookie

`EventSource` — the only way a browser consumes SSE — **cannot set request headers**. That is a
limitation of the browser API, not an oversight, so `isAuth`, which reads `Authorization: Bearer`,
can never be satisfied by an SSE connection.

What `EventSource` does send, given `withCredentials: true`, is cookies, and this app already
issues an `HttpOnly` refresh cookie at login. So `requirePermissionViaCookie` takes the same
action and subject every other guard takes and verifies that cookie exactly as `POST /account/refresh`
does — signature **and** presence on the user document — so a revoked or
logged-out token is rejected, not merely an expired one.

::: danger Not a query-string token
The obvious alternative is `?token=…`. URLs land in access logs, proxy logs, browser history and
`Referer` headers, and a refresh token in any of those is a full account takeover.
:::

### From `understand/analytics.md`

Two rules follow from consent being the data subject's own. An event about another person is sent
as the actor, never as the subject: an admin creating or deactivating an account emits under the
admin's id, gated by the admin's consent, with no target id in it. And an event of a request that
carries no session yet (a sign-up, a login, a restore by link or at sign-in) is gated on the
account's own answer, the one the sign-up form just gave included; the banner header counts only
for an account that never answered.

#### Erasure in PostHog

An account's id reaches PostHog as `distinct_id`, so erasing the account (Art. 17) must delete it
there too. A hashed id would still be personal data (Recital 26), so the standard is PostHog's API
delete, with `delete_events: true` ([data deletion](https://posthog.com/docs/privacy/data-deletion)).

### From `understand/external-services.md`

#### CONFIG — standard protocols, no code

| Concern                 | Protocol          | Default                                                                      | Where to read                                       |
| ----------------------- | ----------------- | ---------------------------------------------------------------------------- | --------------------------------------------------- |
| **Transactional email** | SMTP (nodemailer) | any SMTP host; a JSON transport under test, and the demo outbox in demo mode | [Email & PDF](../understand/email-and-rendering.md) |

#### 4 · Adding a provider to a port

The five ports share a shape, so the work is the same each time:

### From `build/asyncapi-workflow.md`

#### Two bundles: the whole contract, and the shared half

| File                   | Holds                                                 | Who reads it                                    |
| ---------------------- | ----------------------------------------------------- | ----------------------------------------------- |
| `asyncapi.yaml`        | every channel — SSE, the queues, the domain events    | this repo: `gen:asyncapi`, `lint:asyncapi`      |
| `asyncapi.public.yaml` | every channel except the queues and the domain events | the paired frontend, as its own `asyncapi.yaml` |

#### Generated TypeScript types

```ts
import type { ObservabilityMetricsPayload, EmailJobPayload, ImageDigestJobPayload } from '@types';
import { WORKER_CHANNELS, OBSERVABILITY_CHANNELS } from '@types';
```

#### One alias per message

Every `components.messages` entry gets its own `export type <Message> = <Payload>` alias, even
when several messages share one payload — `observability.metrics.snapshot`, `.updated` and
`heartbeat` all carry `ObservabilityMetricsPayload`, and all three get their own alias. No
hand-written caller uses any of them: real code imports the shared payload type directly, the same
way `mailer.ts` names its own `EmailJob` rather than a generated `EmailJobMessage`.

#### Shared with the frontend

| Repo     | Command                                                                                  | Reads                                                          |
| -------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Backend  | `tsx scripts/contracts/generate-asyncapi-types.ts --out src/types/asyncapi.generated.ts` | this repo's `asyncapi.yaml` — every channel                    |
| Frontend | `tsx scripts/contracts/generate-asyncapi-types.ts --out src/types/asyncapi.generated.ts` | its `asyncapi.yaml`, which is a copy of `asyncapi.public.yaml` |

Everything else is module-owned, declared in that module's own private `asyncapi.internal.yaml`
(see [Contract Fragmentation](../build/contract-fragmentation.md)):

#### Breaking-change gate on the public catalogue

`GET /webhooks/events` serves `asyncapi.public.yaml`, and a subscriber builds against its event names and payload shapes — so a change that drops or narrows one breaks them silently, not loudly. `npm run check` (`scripts/contracts/check-asyncapi-breaking.ts`) diffs the working tree's bundle against `origin/main`'s, at their merge-base (no bundle is committed, so it exports that commit's tree to a scratch folder and bundles it there with that commit's own fragments); each nested command is killed after 5 minutes and the check fails with its name, rather than hanging the hook, through `@asyncapi/diff`, and fails on any change it classifies as breaking.

### From `understand/modules.md`

The table lists what a module MAY have. What decides **where** in the module a file goes is one
rule, and `account` is the module that forced it to be written down:

Under it, `account`'s token surface sits in `session/`, its behaviour in `services/`, and its
collection files are plainly `model.ts` and `repository.ts`. A file at the root is a layer, and a
folder is a subject.

Nothing central enumerates these. `audit.ts` and `metrics.ts` register or augment
themselves on import, and `events.ts` holds only the event names (the payloads are in `asyncapi.domain-events.yaml`); `locales` is declared in the manifest so the i18n boot can walk the registry
without naming a domain.

`providers/` is a **module-tier port**: the same inversion as `AuditSink` and `ImageStore`, owned
by a domain instead of by the substrate. `account/oauth/providers/` declares what an identity provider must
do (`github.ts` and `google.ts` are real; the `fake` is a test double outside `src/`), and a provider is on when its
client id and secret are set — so adding one means writing a file beside them, while the contract, the service and the
frontend hear nothing. It belongs to `account` and not to `infrastructure` for the reason the
`infrastructure` / `kernel` line already gives: the OAuth handshake is this domain's business, and a
substrate that knew what one was would be holding a business rule. The shape is shared, not
copied — `infrastructure/observability/analytics/index.ts` builds its own `NODE_ANALYTICS_PROVIDER`
seam from `createProviderRegistry` (`infrastructure/runtime/provider-registry.ts`).

#### What is guarded, and by what

| Rule                                                                     | Guard                                                                                           |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| No `moduleFixtures` entry names a module `enabledModules` does not mount | `ModuleFixturesAreMounted`, a compile-time check in `scenarios/check.ts` (against `ModuleName`) |

### From `understand/redis-cache-keys.md`

`cacheScopeKey` is the [`hasAnonymousReadScope` check](../understand/redis-cache.md#no-caching-depends-on-who-is-asking): `guest`, or undefined to bypass.

#### Response headers

**`Cache-Control` itself:** every response starts as `no-store` (`installRoutes`, after the static
files, so an image keeps its year-long cache), and the rules below overwrite it on the routes that
opt in. A response is uncacheable unless a route says it is, so a secret in one (`POST /api-keys`,
a webhook secret, an audit page) cannot be kept by a shared cache or a browser's disk because an
opt-in was forgotten. An error answer is `no-store` too, whatever the route set before it failed
(`rejectResponse`).

**The `Vary` headers:** `Authorization`, because `getAuth` derives `authContext` from it, or from
the session cookie in cookie mode — without this, a shared cache could serve one anonymous response
back to an admin, the same class of bug `GET /account` once had. `Accept-Language`, because
`attachLocale` already sets it and a route reaching this by another path should still declare it
— except on a [language-neutral route](#language-neutral-routes), whose success has no words in it.
`Cookie`, set by `getAuth` itself and only in cookie mode, since there the cookie is the credential;
`cache.ts` may not import the kernel, so it cannot say it.

**One throw guards a mounting mistake, not a runtime condition:** `noStore` already forbade
caching. Left unchecked, the `Cache-Control` set here would REPLACE that header rather than merge —
exactly how `GET /account` once cached a caller's profile for an hour behind a router-wide no-store
mount.

#### Language-neutral routes

| Where | What a language-neutral route does                                              |
| ----- | ------------------------------------------------------------------------------- |
| Key   | The language segment is `-`: one entry for every visitor (`GET:/shop?:guest:-`) |

`attachLocale` runs before routing, so it cannot read a flag off the route that will match. Each
module lists its own reads (`AppModule.languageNeutralReads`), `locales` hands the merged list to
`middlewares/locale.ts` at boot, and each cached route also declares `languageNeutral: true` on its
`setCache`. `tests/integration/language-neutral-routes.test.ts` fails when a module's list and its
routes differ, and checks that two `Accept-Language` values get one body and one entry.

### From `build/run-locally.md`

#### Getting Started

From a fresh clone to a browsable API with demo data. Five minutes, three commands, no manual
editing.

#### Explore the API without writing a client

`contract.generated.bruno.yml` carries one request per operation the contract declares, pre-filled with **values the seeded database actually holds**.
Import it into Bruno and start clicking; `POST /account/login` already carries credentials that work.

#### Which database am I looking at?

This repo ships **one** dataset — the `shop` scenario. What changes between the commands below is
not the data, it is which mongod receives it and who put it there.

#### "I destroyed the volumes, and the data was back"

`npm run host -- dev` did not put it there. `compose up` starts two things that matter here — the
`database` container and the `app` container — and `app`'s startup command is
`docker/ensure-deps.sh && npm run db:bootstrap && npm run dev:docker`. The container seeded the fresh volume before it began
serving.

Your host process then connects to that same mongod and finds a furnished shop. Two app processes,
one database.

To make the host process the only API running, start the data services alone and seed them
yourself:

A deployment never runs any of it: `docker/deploy.sh <client>` starts the stack and its one-shot
`setup` runs `db:sync` and then `access:bootstrap` (the same scripts as `npm run deploy:setup`, started with `node --import tsx` because the image has no npm), which upserts the shop row and
nothing else, and `scenario:apply` refuses outright unless `NODE_ENV` is `development` or `test`.
See [Deploy and rollback](../operate/deploy-and-rollback.md).

#### Running on the host instead

```bash
npm run host -- dev              # the API on the host, against the containerised database
npm run host -- db:bootstrap     # any script works the same way
npm run host -- scenario:apply:reset
npm run host -- tool -- db:cache:clear
```

`.env-example` ships `NODE_RABBITMQ_URL` commented out, so a host-run API has no broker configured
and does its jobs inline. To use the containerised broker, set it to `amqp://guest:guest@127.0.0.1:5672`
and run `npm run host -- dev:worker` as well: the API only publishes, and the worker (its own port,
`NODE_WORKER_PORT`, 3010) is what takes the jobs. Image digests and data exports go to the heavy role:
run `npm run host -- dev:worker:heavy` too (port 3011). `host` does not redirect the queue host.

### From `understand/mongodb-mongoose.md`

#### Mongo down: the web app answers in 5 s

The processes that boot the web app (the server and `scenario:apply`) wait at most `WEB_SERVER_SELECTION_TIMEOUT_MS` (**5 s**) for a reachable Mongo
server, so a request during an outage answers `503` with `Retry-After` instead of hanging for the
driver's 30 s. The worker and the scheduled jobs keep the driver's 30 s: nobody is waiting on them.

The dataset is split by ROLE, and the split matters:

#### Conformance is a test, not a build step

No generated dataset file publishes what the API answers for a seeded row. Instead,
`tests/integration/scenarios/shop.test.ts` seeds the `shop` scenario against a real database and
checks two things directly, in `npm test`: every module's declared `scenario.shop` guarantee
actually holds, and a seeded row — read back through the real Mongoose serializer — parses as
valid input to the contract's own generated response schema for that entity.

#### Commands

| Script                                | What it does                                                                                    |
| ------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `npm run scenario:apply [name]`       | Seed an empty database with a scenario (`shop` by default, or `blank`). Refuses a non-empty one |
| `npm run scenario:apply:reset [name]` | Empty the database first, then seed                                                             |

#### What gets seeded

Two named scenarios, registered in `scenarios/index.ts`:

The accounts each scenario creates are listed in [Demo profile](#the-named-accounts).

Fixed `ObjectId` values are used so the data is repeatable and predictable across resets — and so
each record can date itself, since an ObjectId's leading bytes are a timestamp.

### From `understand/events-and-logging.md`

#### Which one do I want?

- **"I need to see what the code did when this broke."** Application log, and the `trace_id` on
  the line to jump into the trace. Never audit — audit has a closed vocabulary and adding to it
  for debugging pollutes a compliance record.
- **"Someone did something security-relevant, and I may need to prove it later."** Audit.
  Logins, permission denials, admin writes, account deletion.
- **"I want to know how users behave."** Analytics. Views, searches, funnel steps.
- **"I want to know how the system is holding up."** Metrics.
- **"This work should not block the response."** Queue job.

The overlap that catches people out is audit vs analytics. `USER_SIGNED_UP` (analytics) and
`auth.signup` (audit) describe the same instant, and both should exist: one answers
"how many signups this week", the other answers "who created this account, from which IP". They
are different questions with different retention rules and different readers.

#### Audit is the one with two destinations

```
emitAuditEvent()
   ├─→ auditLogger (Winston) → stdout → Alloy → Loki      the compliance record
   └─→ AuditSink → auditLogService.record → Mongo auditlogs  the queryable copy
```

The **Mongo collection** exists so `GET /observability/audit` can answer "what has actor X done"
from the API, with no log backend wired up. It carries a TTL index
(`NODE_AUDIT_RETENTION_DAYS`, default 180 days) and is allowed to fail: if the write rejects, the
request continues and the log line has already gone out.

Why a sink rather than a direct call — `src/infrastructure/**` is the bottom of the dependency graph and
`eslint-plugin-boundaries` forbids it from reaching up into `@modules/*`, where the audit repository
lives. So `audit.ts` declares
the port and the `audit-logs` module registers the implementation at boot
(`registerAuditSink`), the same shape as `ImageStore`. The practical payoff: swapping the
destination touches one line there, not every call site.

### From `build/contract-fragmentation-other-bundles.md`

#### `asyncapi.yaml` — one whole document per section, merged

A domain appears three times in this document (`channels:`, `components.messages:`,
`components.schemas:`). **A section is one complete AsyncAPI document** (one exception: [`webhooks`](orders.md#module-owned-webhook-events)):
`src/modules/<name>/asyncapi.yaml` for a domain's public events, exactly as it carries one
`openapi.yaml`; `src/modules/<name>/asyncapi.internal.yaml` for a queue the module owns; and
`shared/contracts/asyncapi.workers.yaml` for the `worker.*` queues that belong to no domain — the
async twin of filing `GET /` under `system`. Each section also declares the SERVER its channels bind
to, so a bundle that leaves a section out leaves its transport out with it — which is what produces
`asyncapi.public.yaml` without a second list of servers to keep in step.
`shared/contracts/asyncapi.root.yaml` holds what describes the deployment rather than a domain, and
no channels.

#### The demo dataset — not a bundle

Each module's seed records live in `scenarios/<name>.ts`, collected by `npm run regenerate` and imported by
nothing under `src/` — no fragment, no text concatenation. What the API actually answers for a
seeded row is not published to a file: it is asserted directly, against a real database, by
`tests/integration/scenarios/shop.test.ts`. The one thing consumers can read is
`scenarios/subjects.ts`: the named ids and credentials a consumer that cannot import module code
(a generated client collection) needs to point at a specific seeded row.

### From `understand/modules-template.md`

#### Libraries a module owns

None of this is hand-kept. [Package Dependencies](../reference/package-dependencies.md) derives who
imports what straight from the source tree, and a module that owns one gets a `## Libraries`
section on its own page — why this library, what was rejected — the same shape
[`antibot`](antibot.md#choosing-a-provider) already uses to justify its provider choice.

Every field is read by something: each router in `mounts` is mounted at its `basePath`, `locales` is handed to
i18next, `subscribe` attaches the module's event handlers, `onRegistered` runs once every module is
known — installing a kernel port, or resolving a cross-module lookup like `locales`'
`translatables`. That is the bar for a field being here at all. The subdomain and the `dependsOn` graph live next to
the manifest, in the module's own `module.yaml` — one plain file, read by `.dependency-cruiser.cjs`
as the enforced allow-list behind `npm run check`, not by the app at runtime — see
[Strategic DDD](../understand/strategic-ddd.md) §2 and §4. Demo data is not on the manifest either:
`scenarios/<module>.ts` reads a module's repository and factories directly.

`workerMounts` is the same pair for the worker process (`src/worker.ts`), on its own port: only
`observability` fills it, with the Prometheus scrape, because two alert counters move only in the
worker. A route that needs a session or a rate limit belongs in `mounts`, never there.

### From `understand/modules-graph.md`

The reverse direction is domain events, and it is a **separate** graph on purpose — an event edge is
exactly the edge that would have made the import graph a cycle:

That is one example. Every module page's generated neighbourhood graph (see
[the Modules overview](start.md)) draws its own event edges as dotted arrows.

A user's hard delete is deliberately not in this table: it is not an event. Each module declares a
`personalData.erase` hook and `users` runs them all inside one transaction, so a failing eraser
aborts the whole erasure instead of being logged and skipped. The inactivity job's
`personalData.minimise` hooks are the same shape without the transaction: each is idempotent, and
the account is stamped minimised only once every hook succeeded, so a failure is retried next night.

### From `build/concurrency-testing.md`

The trap is that the test still **passes**: "not two users" is trivially true when two of the requests never reached the handler. So the limits are raised in `tests/support/setup-environment.ts`, and the shared assertion rejects a 429 explicitly rather than lumping it into "not a success". One case keeps a small, freshly-constructed limiter to prove the budget is still enforced rather than switched off.

#### The races, and their shapes

Reading the code found four; a later sweep over money found a fifth. Three were ordinary bugs; the other two are worth knowing as patterns.

The fourth row is the interesting one. Correct code with no tests is one refactor away from incorrect code, and its retry branch, attempt budget and duplicate-key check were all live mutants behind a comment explaining why they worked.

#### Not every read-modify-write is a lost update

The hazard is **rebuilding** the array, not mutating it. And the second row is the trap, because
filtering to remove an element is the obvious way to write it and reads as more functional than the
alternative — while turning a targeted removal into a wholesale overwrite that erases whatever
another request added in between. On `oauthAccounts` that means an unlink silently restoring a provider
link, or a fresh link going missing. (Sessions and one-time tokens used to be this kind of array on
the user; they are their own rows now, one per session, so there is nothing to rebuild.)

### From `build/openapi-workflow.md`

#### Operation names

| Verb  | Means                            |
| ----- | -------------------------------- |
| `get` | read one record (`getOrderById`) |

### From `understand/redis-cache.md`

#### Draft previews

A third case beside `scopeKey`'s `true` and `false`: the draft-preview flag. A staff caller whose
first `Accept-Language` choice is a switched-off language is answered in it ([previewing a draft](locales.md#previewing-a-draft)), and that answer must never meet a
visitor.

#### Read next

- [Scaling & Graceful Shutdown](../understand/scaling.md) — where the workers sharing this cache come from
- [Request Flow](../understand/request-flow.md)
- [MongoDB & Mongoose](../understand/mongodb-mongoose.md)
- [Prometheus](../operate/prometheus.md)
- [OpenTelemetry](../operate/opentelemetry.md) — Redis spans show every command

### From `understand/observability-layer.md`

#### The Observability Layer

[Observability Stack Reference](../operate/observability-reference.md) maps the **external stack** —
Prometheus, Loki, Tempo, Grafana, the OTel collector — and its config. This page is about the
**code in this repo**: what the layer is made of, and which seams hold it together.

3. **Audit fails open, deliberately, in two layers.** The log line is the compliance record and goes
   out first; the queryable Mongo row is a convenience the sink adds, fire-and-forget, swallowing its
   own errors. A Mongo hiccup cannot turn a rejected login into a 500. What the swallow cannot say on
   its own is counted — `audit_sink_failures_total` — because
   `GET /observability/audit` answering `{ items: [] }` otherwise looks exactly like "nothing
   happened".

4. **Liveness, readiness and the detailed snapshot are three different endpoints, on purpose.**

    | Endpoint                    | Answers                                                                                                         | Cost                                                                                                       | Who probes it                                                                                      |
    | --------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
    | `GET /livez`                | Is the process alive at all?                                                                                    | Nothing — no I/O                                                                                           | The container HEALTHCHECK (Docker/Swarm treat HEALTHCHECK as liveness)                             |
    | `GET /readyz`               | Should this instance receive traffic RIGHT NOW? (`runtime/readiness.ts`: booted, not draining, Mongo connected) | One in-memory phase read + one Mongoose `readyState` read — no I/O                                         | A load balancer, on a fixed interval — exempt from the global rate limiter for exactly that reason |
    | `GET /observability/health` | Can this instance serve, and what specifically is missing?                                                      | The job half (`job-health.ts`) runs one `leases` query; the rest reads each adapter's own connection state | An operator, a dashboard, or anything that wants the WHY behind a `/readyz` failure                |

    Conflating liveness with either readiness check means an orchestrator restarting a healthy
    container because Redis blinked — restarting it does not bring Redis back. Conflating `/readyz`
    with `/observability/health` means either a load balancer paying the detailed snapshot's cost on
    every poll, or an operator losing the detail a bare boolean can't carry.

#### Two routes that are not contract-tested from the request side

Both for transport reasons rather than contract ones:

- `GET /observability/events` — SSE never completes, so supertest hangs on it. Its payload is
  `asyncapi.yaml`'s to pin anyway.
- `GET /observability/metrics` — the 200 needs `NODE_METRICS_TOKEN` in the process environment.
  `src/modules/observability/tests/unit/metrics-scraper.test.ts` covers it there instead, including
  the deny-by-default 503 that fires when the token is unset.

### From `understand/defences/crypto-and-secrets.md`

The rule this codebase follows, and the reason most rows below are one line: **never implement a
primitive.** `node:crypto`, `jose` — and where a choice exists, the boring one.

#### Hashing passwords

| Attack                   | How it works                                               | This boilerplate                                                                                                                                                                                                                                     |
| ------------------------ | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Weak password hashing    | MD5/SHA-1, unsalted, fast hashes; rainbow tables           | argon2id from `node:crypto`, salted per hash, applied in a pre-save hook so a plaintext value never reaches storage — `users/model.ts`, `infrastructure/security/password-hash.ts`                                                                   |
| Insufficient work factor | argon2 memory or passes too low, PBKDF2 iterations too few | m = 19 MiB, t = 2, p = 1 (OWASP's second argon2id profile), written once as named constants; a stored hash carries its own parameters, so raising them later never strands an account — `infrastructure/security/password-hash.ts`                   |
| Timing side channel      | a non-constant-time compare, or an early-exit loop         | A login miss compares against a dummy argon2id hash, so an unknown email costs the same as a wrong password — `account/services/login.ts#DUMMY_PASSWORD_HASH`. The metrics credential uses `timingSafeEqual` — `metrics-scraper.ts#isMetricsScraper` |

**Why argon2id, and why from `node:crypto`.** It is OWASP's first choice, and unlike bcrypt it has no
72-byte input limit: bcrypt silently ignored everything after byte 72, so two long passwords sharing
that prefix were the same password. Node 24.7 added `crypto.argon2`, so there is no native addon to
rebuild on every Node major and no package to patch; the boilerplate's `engines.node` is `>=24.15`
for it. Node supplies the primitive; the PHC string and the constant-time compare are the small
part this repository still writes, tested for the cases that matter (a 100-byte password, a foreign
hash, a hash made at another cost).

#### Randomness and keys

| Attack                   | How it works                                                  | This boilerplate                                                                                                                                       |
| ------------------------ | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Hard-coded / shared keys | the same secret across environments, in source, never rotated | Each secret is its own environment variable with its own boot check. Signing-key rotation is documented at [Security](orders.md#signing-key-rotation). |

#### Read next

- [Authentication](../understand/defences/authentication.md) — what these primitives are holding up
- [Data layer](../understand/defences/data-layer.md#secrets-stored-with-the-data) — the same secrets, from the storage side
- [Infrastructure](../understand/defences/infrastructure.md) — where the keys come from at boot
- [Security](orders.md#signing-key-rotation) — the rotation procedure

### From `understand/defences/client-side.md`

#### Cross-origin reading and navigation

| Attack        | How it works                                                    | Whose row                                                                                                                                                                              |
| ------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open redirect | `?next=` not validated; used for phishing and OAuth token theft | **Closed here.** The redirect URI and post-login URL are both derived from server config, never from the request or the provider's answer — `account/oauth/config.ts#oauthRedirectUri` |

#### Data the browser holds

| Attack                           | How it works                               | Whose row                                                                                                                                    |
| -------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Sensitive data in client storage | tokens in `localStorage`, PII in IndexedDB | Shared. This API's part is keeping the REFRESH token in an `httpOnly` cookie the frontend cannot read at all — `account/session/cookies.ts`. |

#### Read next

- [Authentication](../understand/defences/authentication.md) — the cookies and tokens every shared row above is about
- [Infrastructure](../understand/defences/infrastructure.md#headers-the-browser-acts-on) — the headers half
- [HTTP and caches](../understand/defences/http-and-caches.md) — cache deception, from the server side
- The frontend's own [Web Attack Defences](https://github.com/Guebbit/boilerplate-vue-frontend/blob/main/docs/understand/web-attack-defences.md) — every row marked "frontend" above

### From `understand/tools-explained-core.md`

#### Tools explained: core and data

| Tool                                                                                  |
| ------------------------------------------------------------------------------------- |
| [JWT (jose) and password hashing (argon2id)](#jwt-jose-and-password-hashing-argon2id) |

#### JWT (jose) and password hashing (argon2id)

**What it is.** JSON Web Tokens (JWT) are signed, compact tokens that carry claims (user ID, role, expiry) without a server-side session store. argon2id (from `node:crypto`) is a password hashing algorithm designed to be slow and memory-hungry — which makes brute-force attacks expensive.

**Problem it solves.** A signed token lets another service check a login without calling this one, and a short-lived one limits what a leak is worth. It does **not** save a database read here: every request still looks the account and its roles up, so the token's "no lookup" benefit is not one this repo collects. argon2id prevents a leaked password hash from being reversed quickly.

**In this repo.** One of two session modes, picked by `NODE_SESSION_MODE` ([Two ways to stay signed in](../understand/sessions.md)). `jwt` (default): a short-lived access token (Bearer header) plus a long-lived refresh token (HttpOnly cookie), the refresh token also stored server-side so it can be revoked. `cookie`: one random session id kept hashed in the database, no JWT at all. argon2id hashes passwords at user creation and verifies them at login.

#### RabbitMQ

**Problem it solves.** Some operations (sending email, generating a PDF) are slow or unreliable. Running them inside the HTTP handler means the client waits for them to finish — and if they fail, the request fails too. A message queue decouples the trigger from the work: the handler publishes a job and responds immediately; a separate consumer does the heavy work at its own pace and retries on failure.

### From `understand/modules-tiers.md`

| Feature                 | Home                                           | Why it is not kernel                                                              |
| ----------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------- |
| Prometheus scrape guard | `src/modules/observability/metrics-scraper.ts` | guards one module's own route, not shared — see [observability](observability.md) |

In `account` it closes a `users → account → users` cycle, because `users`' own admin routes need
`requirePermission`. In `app` it makes modules import upward. So `kernel` declares what it needs —
"turn this token into a user" — and `account` registers an implementation at boot. Same inversion as
`AuditSink` and `ImageStore`. See `src/kernel/authentication.ts`.

### From `build/contract-fragmentation.md`

#### The seven bundles

| Bundle  | Written to                                   | Built from                                              |
| ------- | -------------------------------------------- | ------------------------------------------------------- |
| `bruno` | `contract.generated.bruno.yml` _(untracked)_ | `openapi.yaml` + the demo dataset — **generated whole** |

#### Which fragment owns which operation

The module's `module.yaml` and its `openapi.yaml` say which paths and tags it has; no table here
repeats them, because a table of them goes stale the day a module lands. `access` is the one module
with no HTTP surface: its `openapi.yaml` is components only (`paths: {}`).

Also note that `Auth` and `Account` are two tags over one `basePath`. **Fragment by `basePath`, not
by tag** — tags are a documentation grouping and one module may legitimately use several.

- `private-no-cache`: the route mounts `privateNoCache`.
- `revalidate`: `setCache` with `browserRevalidate`.
- `max-age: <s>`: `setCache` without it, the browser keeps the answer for `<s>` seconds.
- `no-store`: never cached (a PDF, an export). No `304`; the bundler declares
  `Cache-Control: no-store` on the `200`. Declared only: no router middleware marks it, so the test
  does not compare it with the routers.

#### Client hints a fragment can put on an operation

| key                | on               | what the client does with it                                                                                                                                                                                                                                                                                                                                                            |
| ------------------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `x-redirect-query` | a `302` response | lists the schema of a query parameter on the redirect (`error` on the OAuth callback), inline. A `$ref` under an `x-` key is inlined by the bundler and its component pruned, so the set cannot be a shared schema; both repos' generators emit it as `REDIRECT_QUERY_ENUMS` (the backend's is `api.generated/redirect-query.ts`, from `scripts/contracts/generate-redirect-query.ts`). |

### From `understand/defences/human-and-social.md`

Included rather than omitted for one reason: **software decides how much a successful social
attack is worth.** Phishing is not preventable from a codebase, but "phished credential equals
full account takeover" versus "phished credential equals one factor of two, and still cannot
change the email" is entirely a design decision.

#### Getting the credential from the person

| Attack                 | How it works                                       | What this codebase changes about it                                                                                                                                                                                                                                                              |
| ---------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Phishing               | a look-alike domain and an urgent message          | Cannot be prevented here. What it is WORTH is reduced: TOTP means a captured password is one factor, and step-up means the captured session still cannot change the email or delete the account — see [Step-up authentication](../understand/defences/authentication.md#step-up-authentication). |
| Homograph / IDN attack | a domain visually identical in Unicode             | DNS and the registrar. Every link this app sends is built from `NODE_FRONTEND_URL`, so a genuine mail never points anywhere else — `account/emails.ts`                                                                                                                                           |
| Consent phishing       | an OAuth app that looks legitimate harvests scopes | No surface: this application is an OAuth CLIENT, never a provider, so there is no consent screen here to imitate.                                                                                                                                                                                |

#### Getting it from the staff

| Attack                          | How it works                                                           | What this codebase changes about it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pretexting support              | a fake identity persuades staff to reset a password or change an email | There is nothing for staff to be talked into: no staff route sets a password, clears a second factor or changes an email (`update:User` covers profile fields only), so a convincing story has no button to reach. The owner uses "forgot password" and the confirm link like anyone. A lost authenticator plus lost backup codes is a technician's hand edit in the database ([the procedure](../operate/locked-out-account.md)), with no app path and no recovery feature to abuse. There is intentionally no self-service email reset either, because that would reduce 2FA to mailbox possession, the exact thing it exists to defend against. |
| MFA fatigue                     | repeated push prompts until one is approved                            | Out of reach by construction — no push factor exists. See [The second factor](../understand/defences/authentication.md#the-second-factor).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Shoulder surfing / device theft | physical access to an unlocked device                                  | Refresh tokens are revocable per session, so a lost device can be cut off without changing the password — `account/routes.ts`' session management, behind step-up.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

#### What a boilerplate can honestly claim here

- **Almost nothing on this page is closed by code.** Every row's real control is a process — training,
  a verification script for support, a registrar lock.
- **Three rows ARE closed**, and only because the feature they attack was never built: consent
  phishing, MFA fatigue and SIM swap. Not building a factor is a legitimate defence, and it is the
  cheapest one available.
- **The rest is blast radius.** Two factors, short-lived access tokens, step-up on anything that
  matters, revocable sessions, and an audit trail on staff writes. Each one converts "compromised"
  into "compromised, and here is exactly how far it got".

#### Read next

- [Authentication](../understand/defences/authentication.md) — the factors and the step-up gate
- [Email](../understand/defences/email.md#mail-claiming-to-be-this-app) — SPF/DKIM/DMARC, the anti-spoofing half
- [Authorization](../understand/authorization.md) — least privilege for staff accounts
- [Infrastructure](../understand/defences/infrastructure.md#seeing-it-happen) — the audit trail

### From `understand/defences/disclosure.md`

#### Identifiers and URLs

| Attack                 | How it works                                                    | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sensitive data in URLs | tokens or emails in query strings reach logs, referrer, history | Reset, verification, restore and email-change tokens travel in the URL FRAGMENT (`#token=`): a browser never sends a fragment to a server (RFC 3986 §3.5), so it reaches no access log, proxy log or `Referer`. The confirm page reads it and clears it (`router.replace`) before the exchange request. They are also single-use and time-boxed. No credential is ever a query parameter — `account/config.ts`. |
| Referrer leakage       | no `Referrer-Policy`; outbound links from private pages         | `helmet()` sets `Referrer-Policy: no-referrer` — `app/security.ts`. The frontend's static server sets the equivalent for the pages this app never touches.                                                                                                                                                                                                                                                      |

#### Read next

- [Authentication](../understand/defences/authentication.md) — enumeration through the credential endpoints
- [Authorization](../understand/defences/authorization.md) — the scoping that makes an id safe to reveal
- [Runtime](../understand/defences/runtime.md) — crashes, and what they print on the way out
- [Data protection](../understand/data-protection.md) — the same fields under a privacy lens

### From `understand/rabbitmq.md`

#### Read next

- [Email & PDF Rendering](../understand/email-and-rendering.md) — primary queue use case
- [Runtime](../understand/runtime.md) — startup/shutdown lifecycle
- [AsyncAPI Workflow](../build/asyncapi-workflow.md) — async contracts for worker queues
- [Redis Cache](../understand/redis-cache.md) — similar optional-infrastructure pattern

### From `understand/defences/automation-and-abuse.md`

#### Login's conditional challenge

Login carries a **conditional** form of rung 3 rather than the unconditional one signup, reset and
contact use: `loginChallengeGate` delegates to `humanChallengeGate` only once `credentialLimiters`'
identity budget is at least half spent.

So an honest first try never sees a challenge, and a credential-stuffing run meets one before it
exhausts the budget rung 1 already bounds. That is the whole design goal of this family stated in
one rule: **put the cost on the behaviour, not on the person.**

#### Read next

- [Authentication](../understand/defences/authentication.md#guessing-the-credential) — the budgets rung 1 extends
- [Denial of service](../understand/defences/denial-of-service.md) — the availability side of the same limits
- [Business logic](../understand/defences/business-logic.md#abuse-of-a-legitimate-feature) — abuse that needs no automation
- [antibot](antibot.md) — the module, and how to choose a provider

### From `understand/authorization-model.md`

**There is no `self` or `any` in a name.** "My own rows" is a **condition** on a rule
(`userId: $caller.id`), as in Solidus' `DefaultCustomer`. What tells a staff door from a customer's
own-rows rule is the **action**, and that is why the vocabulary has two staff actions:

#### A module adds to the roles

| Key       | What it says                                                                                                                                                                                              |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `grants:` | Sets it adds to an existing role or audience. Only sets the module's own `authorization.yaml` declares; write each list as a block list (`- Name`, one per line), because a removal edits it line by line |

A grant to `admin` reaches `system`, which holds the same list. The build refuses a grant to a role
nobody declares, a role declared twice, a set granted to one role twice, and a grant to `system`. A
module that is deleted takes its own grants and its own roles with it. One thing can outlive it: a
role a module declares may list a set of another module (`shop`'s `warehouse` holds `NoteAuthoring`,
which `notes` declares). Deleting `notes` by hand leaves that line behind and the boot stops on the
unknown set; clear it from the surviving files too.

### From `understand/i18n.md`

#### Which languages exist

::: warning The deployed list is read once, then cached — and that is load-bearing
`i18next.init()` registers its resources from this list at boot and never revisits them. A
per-request directory read would let the two disagree: drop a new `<locale>.json` onto a running
server and the middleware would start negotiating `es` while i18next has no Spanish resource and
silently serves the fallback. Caching makes "what has a deployed dictionary" and "what i18next can
resolve" the same list, at the cost of a restart to add a locale — which is what a deploy does
anyway. A language registered in the database is a different matter, see below.
:::

#### Two tiers, and they never merge

The API's own dictionaries (`shared/locales/*.json` plus every module's `locales/`) are what `t()`
resolves. They are separate from the frontend-tenant rows a frontend downloads for its own UI —
see the `locales` module.

#### Database overrides

The files are **defaults**. Someone who never opens a code editor can override any key from the
admin screens, and those edits are backend-tenant rows in the `locales` module's collection.

### From `understand/security-rotation.md`

#### Security: key and credential rotation

How the signing-key and encryption-key rings work. The steps to rotate are in [Rotate keys and credentials](../operate/key-rotation.md).

**`jwt` mode only** — a `cookie` deployment signs nothing and has no ring to rotate.

How to run a rotation: [Rotate keys and credentials](account.md#signing-keys).

#### Encryption-key rings

`NODE_TOTP_ENCRYPTION_KEY`, `NODE_WEBHOOK_SECRET_ENCRYPTION_KEY` and `NODE_PII_ENCRYPTION_KEY` are each a **ring**, the same shape
as the JWT secrets above, but its labels are derived from the keys instead of written (the JWT `kid` is a
SHA-256 of the secret; here it is an HKDF subkey, below):
`<new-secret>,<old-secret>`, newest first, `parseVersionedKeyRing` in
`@infrastructure/security/versioned-secret`. Each key's label is the fingerprint of an HKDF subkey of
the key (so it never publishes a hash of the key), `versioned-secret.ts` stamps every ciphertext it
writes with the label of the entry that wrote it, and a decrypt looks up the STORED label rather than
assuming `ring[0]`. An operator writes no label; a `name:` prefix on an entry is accepted and ignored.
Two keys written without labels, or with the same one, therefore can no longer make old data unreadable.

### From `build/fuzz-testing.md`

#### Three callers

Each operation is fuzzed three times over:

| Caller           | What it proves                                                               |
| ---------------- | ---------------------------------------------------------------------------- |
| an admin         | the deepest code paths never 5xx and always answer on-contract               |
| a plain customer | the surface refused to a customer is refused on-contract, never with a crash |

The two refused callers run a quarter of the requests: a refusal rarely depends on the body.

#### What it does not cover

`multipart/form-data` operations are skipped. Their bodies are files, and `fast-check` has nothing useful to say about a PNG; the upload path is covered by `tests/integration/upload-security.test.ts`, which drives real magic-byte checks. A test asserts that the skipped set stays small, so "skipped" cannot quietly become "skipped everything".

### From `understand/tenancy.md`

#### 6 · Why the code still has tenant columns

Three collections still carry an explicit column, and each earns it:

None of them is on either public API contract — keeping the column costs nothing outside the backend,
and removing it would be a two-module refactor with no functional gain.
[API Keys](api-keys.md#the-story) already states the tenant-scoped-only design in full;
this section doesn't restate it.

**One place it stays half-scoped, deliberately not fixed:** the webhooks fan-out
(`src/modules/webhooks/services/publish.ts`) matches every enabled subscription against an event
with no tenant filter at all. Correct here — there is only one site's subscriptions to match. See
[§10](../understand/tenancy.md#_10-·-what-we-deliberately-did-not-build) for what pooled would have to fix about exactly this.

#### 9 · When to revisit this decision

- More than ~15–20 client stacks, and updating them has become the thing you dread.
- A single client needs many isolated organisations **inside** their own instance.
- Self-service signup — a client onboards without anyone provisioning a stack for them.

### From `understand/strategic-ddd-barrel.md`

    > The repositories, both models and every counter primitive are deliberately absent:
    > publishing one would hand back the ability this module exists to take away. A sibling asks
    > for a transition by name and gets a boolean — what it costs in counters is not their
    > business.

    The same rule holds for the raw write a `…ById` door delegates to (`update(doc)`, `remove(doc)`):
    the barrel publishes the door, not the write. When a sibling has a legitimate reason to hold the
    loaded document, the module names a narrower door for it: `users` serves `account` through
    `updateOwnProfile`, `scheduleOwnDeletion`, `restoreOwnAccount`, `eraseScheduledDeletion`, `softDeleteInactive` and `eraseInactive`, see
    [users](users.md#the-doors-a-sibling-module-may-use).

The narrowest surface in the repo is `observability`'s — it owns no collection and no data a
sibling could want, so its barrel publishes services nothing has needed to import yet (see that
module's own page). The widest is `users`, and it is wide
because it is the `users` end of the one shared-kernel relationship in the repo — `account`
authenticates the record `users` administers. The credentials stay on that record deliberately;
the reasoning is in [account-two-factor](account-two-factor.md#what-the-user-document-carries).

### From `build/contract-testing.md`

#### Patterns

Two recurring shapes across the per-module `api.contract.test.ts` files:

Who is refused is not a module file's job. The authorization sweep (`tests/contract/authorization-contract.test.ts`) sends every route that mounts an identity guard a callerless request, and every guarded route a request as each tenant persona (the two audiences with no stored role, and every preset role, the administrator included), and holds the answer to the role file. `tests/cross-cutting/identity-guards-follow-the-spec.test.ts` holds the other half: that no route is missing the guard its `security` names, and no route locks what the spec calls open. A module's contract file therefore asserts a 401 or a 403 only when it checks more than the status: an error `code`, a row left untouched, a refusal decided after the row is loaded (an ownership-aware rule, a stale session asked to re-authenticate). Malformed path, body and query ids are owned the same way by `tests/integration/malformed-ids.test.ts`, with the same exceptions: a module test sends one only when it checks more than the status, or when it is the route's only contract test of that 404 or 422.

Every file still drives the 404 and 422 branches through the real route: the automatic check judges those against their OWN documented schema (`GetUsers404Response`, not the success one), so a `Problem` body that drifts from what's declared is exactly as much a contract break as a success response would be.

#### Both session modes

The suite runs under either `NODE_SESSION_MODE` (`npm run test:contract` is `jwt`, the default;
`npm run test:contract:cookie` is `cookie`), and CI runs both. So a contract test never reads
`data.token` straight off a login, nor calls `POST /account/refresh` to get a fresh bearer: both
are `jwt`-only. It asks for the credential in a way that works in either mode:

| Need                                            | Use                                                                                                            |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| A signed-in account, from `POST /account/login` | `authenticateAs()` or `loginBearer(email)`: `transport: "bearer"` makes `cookie` mode answer with a `ses_…` id |
| A bearer for a session a cookie names           | `bearerForCookie(cookie)`: a `ses_…` id is its own bearer, a refresh token is exchanged                        |
| A session that proved only what the test says   | `mintSession(userId, { amr })` (`account`'s `tests/factories.ts`): goes through the strategy                   |
| What a re-proof claimed (`amr`)                 | `claimedAmr(response, userId)` (`account`'s contract `support.ts`): the token's claim, or the row              |

A case that is about one mode's own machinery (refresh rotation, the origin check) lives in
`account`'s `session-modes.test.ts`, which names the mode it is about.

### From `build/load-testing.md`

#### k6 runs in a container, not on the host

```
${CONTAINER_ENGINE:-podman} run --rm -i --network=host -e BASE_URL="${BASE_URL:-http://localhost:${NODE_PORT:-3000}}" -e TARGET_PATH="$2" -e TOKEN -e VUS -e DURATION -e K6_EMAIL -e K6_PASSWORD -v ./tests/load:/scripts:Z grafana/k6:1.8.1 run /scripts/${1:-hit}.js
```

Two kinds of script live in `tests/load/`:

### From `build/documentation-style.md`

#### Troubleshooting

```md
---
type: troubleshooting
audience: [staff]
---

#### <When X happens>

<One line: who this is for.>

#### Still stuck

- [<the page that owns the area>](../build/x.md)
```

### From `understand/tools-explained.md`

#### JWT (jose) and password hashing (argon2id)

**What it is.** JSON Web Tokens (JWT) are signed, compact tokens that carry claims (user ID, role, expiry) without a server-side session store. argon2id (from `node:crypto`) is a password hashing algorithm designed to be slow and memory-hungry — which makes brute-force attacks expensive.

#### Nodemailer + EJS (email)

→ [Email & PDF Rendering](../understand/email-and-rendering.md)

#### Puppeteer / puppeteer-core (PDF)

**What it is.** Puppeteer is a Node.js library that controls a Chromium browser programmatically. `puppeteer-core` is the same thing without a bundled Chromium binary — you must provide the browser yourself.

**Problem it solves.** Generating pixel-perfect, styled PDFs from HTML is hard with pure-JS libraries. Driving a real browser to render the HTML and export it as PDF produces output that matches what users would see in a browser tab — fonts, CSS grid, images and all.

→ [Email & PDF Rendering](../understand/email-and-rendering.md)

#### Server-Sent Events (SSE)

**In this repo.** `GET /observability/events` streams live process metrics — an initial snapshot, then updates every 5 s and a heartbeat every 15 s. It is an ordinary Express route (`src/modules/observability/services/stream.ts`), so all the usual middleware applies. Event names and payload shapes come from `asyncapi.yaml`.

→ [Observability Endpoints](../reference/observability.md)

#### Grafana (UI)

Full detail: [Observability stack](../understand/tools-explained-observability.md).

### From `understand/defences/ssrf.md`

#### Server-side request forgery

This backend has two paths where that is true — outbound [webhooks](webhooks.md),
which POST to a URL the subscriber registered, and the one-off download of an OAuth provider's
avatar at signup (`adapters/remote-image.ts`) — and one guard built for both,
`infrastructure/adapters/ssrf-guard.ts`. Both reach it through one request function,
`pinnedHttpsRequest` (`infrastructure/adapters/pinned-https.ts`): the one outbound path for a
user-supplied URL. Every other outbound `fetch` in `src/` targets a
hard-coded host. The table below is read against that split: the guarded webhook path on one side,
"no surface at all" everywhere else.

A deployment that never sends webhooks removes the module, and that one path goes with it — see
[webhooks](webhooks.md#not-wanted-remove-the-module).

#### The PDF renderer, specifically

A headless browser is the classic SSRF-by-accident: hand it a URL and it will fetch anything, and
an `<img src="http://169.254.169.254/…">` inside attacker-controlled HTML does the same job.

#### What an SSRF primitive would reach

Listed because a guard is only as reassuring as what it protects — and because the webhook path is
constrained, not absent.

#### If you add another outbound fetch

Outbound webhooks and the OAuth avatar download fetch a URL that comes from outside, and
`infrastructure/adapters/ssrf-guard.ts` is the reference the next one should copy rather than
re-derive. The non-negotiables, all of which it already implements:

#### Read next

- [webhooks](webhooks.md) — one of the two outbound paths that take an externally supplied URL (the other is the avatar download)
- [The API surface](../understand/defences/api-surface.md) — consuming upstream APIs safely
- [Data layer](../understand/defences/data-layer.md) — what sits behind the network boundary
- [Authorization](../understand/defences/authorization.md#bypassing-the-check-rather-than-passing-it) — the confused-deputy row

### From `build/docker-and-podman-reference.md`

#### App runtime

| Container | Image                                                                                                        | Port(s)                      | Role                                                                                                                                | Read next                           |
| --------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `app`     | `docker/Dockerfile` (node:26.13.1-trixie-slim + baked `mongod`, and Chromium where `src/modules/browser` is) | `NODE_PORT` (default `3000`) | Runs the Express API. In dev: bind-mounted source, hot-reload. Depends on `database`, `cache`, `limits`, `queue`, `otel-collector`. | [Runtime](../understand/runtime.md) |

#### Core data

| Container | Image                                          | Port(s)                                | Role                                                                                       | Read next                             |
| --------- | ---------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------- |
| `queue`   | `rabbitmq:4-management-alpine` (digest-pinned) | `5672` (AMQP), `15672` (management UI) | Message broker for async jobs (email, PDF generation). Management UI available in browser. | [RabbitMQ](../understand/rabbitmq.md) |

#### The `integrations` profile is where a real consumer would go

`webhook-tester` answers _"did we send it, and what did it look like?"_ — the everyday need, and
the reason it is the default sink.

It does not answer _"can a real consumer actually use this?"_. No sink we point at ourselves can:
that claim needs a tool the audience already uses — n8n, Zapier, Make — verifying a Standard
Webhooks signature in its own environment and calling back in with an API key.

**Nothing is planned for that, deliberately.** It is recorded here because the profile is the
seam it would attach to: another service on this same group, SQLite-backed, a seeded workflow
mounted read-only, and **nothing under `src/`** — the application must not be able to tell whether
it is running. Anyone reaching for it should know the licence question comes first: n8n is
fair-code under the Sustainable Use License, where the line is internal use versus reselling, not
commercial versus non-commercial.

### From `build/module-removal.md`

A rule that holds for every module but is easiest to prove on a shop sample has two homes, so
deleting the sample never takes the rule with it: the generic file proves it on a core entity (`notes`,
`users`, a language, the caller's own account), and the shop's rows live in a `*-shop` sibling or in
the shop module's own `tests/`. Examples: `conditional-writes.test.ts` / `conditional-writes-core.test.ts`,
`etag-on-every-answer.test.ts` / `etag-on-every-answer-core.test.ts` (their shared doors and census are
`tests/support/etag-answers.ts`), `step-up-auth-routes-shop.test.ts`, `staff-reads-shop.test.ts`,
`mailer-templates-shop.test.ts`.

#### Why this is a procedure and not a test

- **A count calibrated to the current build.** `expect(files.length).toBeGreaterThanOrEqual(6)` is
  a copy of the module registry expressed as an integer, in a file that mentions no domain and
  therefore reads as domain-free. There is no name to grep for. The fix is per-canary — assert the
  sweep is consistent with the disk (`found.length === onDisk.length`) with a floor of `≥ 1`.
- **A mechanism test using a domain as sample data.** A test that renders every mail template
  imports each module's `emails.ts`; `mailer-templates.test.ts` holds the core's and
  `mailer-templates-shop.test.ts` the shop's. Every such import is through a legitimate public
  surface, so no import rule can distinguish it from a correct one. What makes it fragile is
  the _reason_ for the import, and that is a judgement call.
- **A named export from a generated file.** The client-collection generator reads
  `scenarios/subjects.ts`, which states only ids and credentials, rather than domain-shaped
  identifiers pulled from a generated file. The fix for that kind of coupling is removing the reason
  the import exists, not a lint rule.

### From `understand/write-methods-errors.md`

#### Status codes a write answers

| Code | When                                                                                                                                                                                                                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 204  | a delete, a logout, a confirm step: done, nothing to say, no body — see [No content](../reference/responses.md#no-content)                                                                                                                 |
| 409  | the write conflicts with the current state — a duplicate, a lifecycle refusal, an action whose target state is already reached, a cap reached (`WEBHOOK_SUBSCRIPTION_LIMIT_REACHED`: deleting a record would let the same request through) |

### From `understand/defences/email.md`

#### Email and notifications

Mail is a security surface twice over: it is the channel account recovery runs through, so whoever
holds the mailbox effectively holds the account — and it is an outbound capability an attacker can
borrow, to send spam or phishing with your domain's reputation behind it.

#### Boot-time refusal

An SMTP host configured without its credentials stops the boot rather than failing silently on the
first password reset — the check on `mailConfig` in `adapters/config.ts`, folded into the boot gate by
`app/config.ts`. Mail that quietly does not send is worse than mail that fails loudly: the
reset flow appears to work and the user simply never receives it.

#### Read next

- [Authentication](../understand/defences/authentication.md#recovery-and-changing-the-credential) — the flows that depend on the mailbox
- [Injection](../understand/defences/injection.md#into-a-protocol-or-a-document) — the CRLF family this page's header row belongs to
- [Denial of service](../understand/defences/denial-of-service.md#making-the-server-do-the-work-outward) — outbound amplification
- [Email and rendering](../understand/email-and-rendering.md) — how the templates work

### From `build/module-lifecycle.md`

::: tip The module to copy is `notes`
Start from `src/modules/notes` ([the module template](../understand/modules.md#the-module-template)), not from
a shop module. It is `tier:core` (every tier carries it; delete it by hand once you have your own module), and it depends on no module and sends no mail. It is also the anchor of the core tests, so it SHOULD stay standalone and keep its shape. It carries a public route above a gate, guarded writes with an own-rows rule and a staff one, a
status lifecycle, a rate-limit budget, locales, a personal-data section with an
export and an erasure, an audit vocabulary and a contract slice, and it shows each optional
capability in its own files, and [its page](notes.md) says what it does. A copy of a shop module starts life with a dependency on the shop that the
core may not have.
:::

- `summary` and the `tier:` tag in `module.yaml` put the module in the index and the `/modules/` sidebar,
  under Core or Demo shop

### From `understand/strategic-ddd-subdomains.md`

- Where the pure rules live is a separate question from which pattern the module uses. A `domain/` of
  pure functions is not a tactical pattern: it is a functional core inside an imperative shell, and any
  pattern, even a Transaction Script, can have one. `account` (`generic`) keeps its session-revocation
  and email-change rules there.
- Evans says the same from the other side: a generic subdomain still gets its own model, and the label
  sets priority and buy-versus-build ([DDD Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf)).
- Keep the useful half of the old rule as a smell, not a ban: expect a generic module's `domain/` to be
  small. A large one says the label, or the build-vs-buy call, is wrong.

Subdomain distillation (§4) asks "how much modelling effort does this deserve". A second, separate
question asks "does this module ship with every deployment, or is it the demo shop's own worked
example" — the `tier:` tag in `module.yaml`, `core | shop`.

### From `understand/defences/real-time.md`

#### Opening the stream

| Attack                  | How it works                             | This boilerplate                                                                                                                                                                                                                                                                                                                                          |
| ----------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unauthenticated upgrade | the handshake skips the middleware chain | `requirePermissionViaCookie(key)` (each stream's own key) verifies the session cookie (`__Host-session`, in both session modes) the way `POST /account/refresh` does, after refusing a foreign `Origin` — signature AND presence on the user document, so a revoked token is rejected — `kernel/middlewares/authorizations.ts#requirePermissionViaCookie` |

**Why this one endpoint authenticates by cookie** rather than by the `Authorization: Bearer`
header every other route uses: the browser's `EventSource` cannot set headers. The cookie is
therefore verified more strictly than a bearer token would be — signature _and_ presence on the
user document — rather than less. The reasoning is at
[Security](../understand/security.md#why-the-sse-endpoints-authenticate-by-cookie).

### From `understand/request-flow-strategies.md`

**Two endpoints deliberately do not parse a generated schema, and say so in place.**
`post-signup` is validated by its service against `SignupBody` plus the two rules the contract
cannot say (the repeat matches, terms accepted), so a direct caller of the service gets the same 422. `post-login` answers one
way for every wrong credential: parsing first makes a too-short password a 422 while a wrong
password of the right length is a 401, and it answers before `recordLoginFailure`, so the attempt
most worth recording never reaches the audit trail.

#### Fire-and-forget work

A promise nobody awaits (the verification mail after a signup, a cache write) has no caller left to
catch its rejection. `void p` does not change that: it only discards the value. The lint rule
`@typescript-eslint/no-floating-promises` runs with `ignoreVoid: false`, so `void p` is checked
like `p`.

#### Signals everywhere

[Winston](../operate/winston.md), [Prometheus](../operate/prometheus.md), [OpenTelemetry](../operate/opentelemetry.md), and [Grafana](../operate/grafana.md) make it easier to debug the same request from multiple angles. Each log line carries a `trace_id` that links back to the full trace in Grafana → Tempo.

#### PUT replaces, PATCH merges

**Not factory-backed:**

### From `understand/layers.md`

- `src/domain-primitives/` is what modular-monolith guides (Ardalis, Milan Jovanović) call the Shared Kernel.
- `src/kernel/` is the module glue: the module system and the authn/authz every guard shares.
- The account and users "shared kernel" is Evans' original two-context sense
  ([Strategic DDD](../understand/strategic-ddd.md)).

#### Adding a domain

Every module gets an `index.ts`, structurally, whether a sibling imports it today or not — a
convenience barrel (`export *` from services, domain rules, events and emails, plus `export type *`
from the model) (not the narrower "only what a sibling needs" rule);
see [Strategic DDD §5](../understand/strategic-ddd.md#_5-published-language-—-the-barrel) for the trade. A
module with nothing to publish yet still gets one, just an empty one — `antibot` is the case — and
an empty barrel forbids import as structurally as no barrel would.

#### Observability in one paragraph

- **Traces** ([Tempo](../operate/tempo.md), via [OpenTelemetry](../operate/opentelemetry.md)) — the timeline of one request, every DB and Redis call, every error.
- **Logs** ([Winston](../operate/winston.md) → stdout) — slim per-request access logs and error logs, each carrying the `trace_id` that links back to a trace.
- **Metrics** (`/observability/metrics`, opt-in) — [Prometheus](../operate/prometheus.md) exposition for HTTP rates/latency and a few business counters.

When something breaks, the log line gives you a `trace_id`, you paste it in [Grafana](../operate/grafana.md) → Tempo, and you get the full picture.

1. **By name.** `import { userRepository } from '@modules/users'` comes through a barrel, so the
   path is innocent and only the binding gives it away. The rule reads the IMPORTED name as well
   as the local one, so `import { userModel as Users }` is the same import wearing a hat.
2. **By path.** `import type { UserRecord } from '../model'` names nothing suspicious, but the file
   it comes from is the schema. Only the specifier catches this one.

`import type` counts. A type-only import erases at runtime, which is the argument for letting it
through and the reason it is not: the type IS the schema. A layer naming `UserDocument` has the
storage layout in its signatures and changes when the collection does. The coupling the rule is
about is the one that survives erasure.

### From `understand/strategic-ddd.md`

Anticorruption layer is deliberately absent from the list. It is the right pattern for a model you
do not control, and every module here is a sibling in this repo. Where a module does wrap an
outside system it does it that way: `account` keeps the OAuth identity providers behind
`oauth/providers/`, so the rest of the module never sees GitHub's or Google's own shapes.

#### Where the map lives

Two places, on purpose, for two different questions. **Which** siblings a module may reach lives in
its own `module.yaml#dependsOn` — a plain array of names, one per module folder, read by
`.dependency-cruiser.cjs` and enforced as the allow-list behind `npm run check`. **What kind**
of reach each edge is, and why it exists, stays in prose: a `# why` comment beside each edge in
`module.yaml`, the `module.ts` docblock for what crosses and what is deliberately not in the import
graph, and the kind label itself on the module pages
(`account.md`, `users.md`).

### From `build/testing-and-docs.md`

Reading it as a shape: the demo records, checked against the API's own serializers by
`tests/integration/scenarios/shop.test.ts` rather than published as a file — and the two
generators that exist because "some data" and "deliberately illegal data" are different questions
from "the demo data".

#### Being the target of the frontend's e2e suites

- **The demo profile — every frontend e2e run.** The frontend's shard runner boots this repo's `npm run demo` once per shard (see [Demo profile](../build/demo-profile.md)); in CI the `frontend-e2e` job is a matrix of five slices plus the antibot run, one per runner, each told its slice by `E2E_SLICE`: the real routes, validators and serializers against an in-memory database seeded from `scenarios/<name>.ts`, reset between specs through `POST /__test/restore`. Response validation on the frontend side parses every answer through the OpenAPI-derived schemas, so a contract violation here is a hard failure there.
- **The live profile — the frontend's PR gate and nightly.** `npm run test:e2e:live` runs the same specs against the fully-composed stack (`compose:restart`, then `host -- e2e:live`, which builds the shop at boot), with `POST /__test/restore` on `npm run e2e:live` between specs (the antibot run keeps `host -- scenario:apply:reset`). This is the one that also exercises what the demo profile deliberately disables: the real cache, the real broker, a session cookie over a real network. The frontend's CI requires it on every PR, and its nightly answers whether `main` here still agrees with `main` there.

### From `build/pairing-and-ports.md`

#### Seed credentials are published, not copied

`NODE_SEED_ADMIN_PASSWORD` / `NODE_SEED_USER_PASSWORD` / `NODE_SEED_EDITOR_PASSWORD` /
`NODE_SEED_MODERATOR_PASSWORD` (and the persona and staff overrides, see
[Demo profile](#the-persona-accounts)) are resolved here and SERVED: the demo
profile's `GET /__test/scenario` answers with every seeded login, and the frontend's
`boilerplate-vue-frontend/tests/support/e2e/scenario.ts` reads them rather than keeping literals
of its own. Override a
password here and the paired suite follows on its next run, with nothing to edit on the other side.

A deployed backend mounts no `/__test/*`; only the `scenarios/` entries do. The live e2e entry
(`npm run e2e:live`) is one of them, so the frontend's `LIVE_RESET_COMMAND` asks it the same two
questions the demo is asked (`POST /__test/restore`, then `GET /__test/scenario`) and writes the
answer to `{describeTo}`. The antibot run keeps the old path: `scenario:apply --describe-to=<file>`
writes exactly what the route serves.

See [Demo profile](../build/demo-profile.md#how-a-scenario-is-built).

### From `understand/defences/files-and-uploads.md`

#### Where it gets stored, and where it is read from

| Attack                      | How it works              | This boilerplate                                                                                                                                                                                                                  |
| --------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Remote file inclusion (RFI) | `?page=http://evil/shell` | No surface, same reason — and the two outbound fetches that take a URL from outside (a webhook subscriber's, and the avatar download at OAuth signup) both go through the SSRF guard, see [SSRF](../understand/defences/ssrf.md). |

### From `understand/request-flow-errors.md`

#### A malformed id has one answer per position

`tests/integration/malformed-ids.test.ts` owns the test of this table: it sends every position its
malformed spellings, so a module test repeats one only when it checks more than the status.

`tests/integration/malformed-ids.test.ts` owns the test of this table: it sends every position its
malformed spellings, so a module test repeats one only when it checks more than the status.

`tests/integration/malformed-ids.test.ts` walks every id site `openapi.yaml` declares and holds it
to the table, so a route added later is covered on its first run.

#### Where a fifth branch goes

In this function, carrying a comment naming which driver raises it and why its status is what it
is — not in a controller, and not as a `try`/`catch` at the call site.
`tests/fuzz/endpoints.fuzz.test.ts` is what surfaces these: a 500 out of it is this class of error
until something proves otherwise.

### From `build/regenerating.md`

#### I changed X — run Y

| You edited       | Run                    | Because                                                                                                                                                                         |
| ---------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scenarios/*.ts` | `scenario:apply:reset` | the database still holds the old records; nothing else needs rebuilding — `tests/integration/scenarios/shop.test.ts` reads the change straight from the fixture on its next run |

### From `build/contract-request-data.md`

`contract.ts`'s shared `afterEach` judges each response too, so an undocumented status fails here as
it does everywhere. That is how the walk found `PUT`/`PATCH /locales/{locale}` answering an
undeclared 409.

#### Endpoint-specific glue

The walker only knows what a zod schema can express. Three things it structurally can't, and the
glue for each is **data**, not a `describe` per endpoint: the file has two top-level `describe`s
(the query-parameter walk and the write-operation walk), and the endpoint-specific parts are tables
in `request-contract.test.ts` (`FIELD_OVERRIDES` relinks a field per operation; `NEEDS_STATE_OR_SIGNATURE`
names the operations a legal body cannot reach a 2xx on, with the reason):

### From `understand/reading-path.md`

#### 3 · `src/kernel/registry.ts` — what a module _is_

The thesis of the repository. A module is a **typed object**, not a folder convention: it declares
its name, routes, locales, scenario guarantees and event subscriptions, and the registry calls what
it declares.

**Take away:** every field on `AppModule` is read by something — `mounts` by
`app/routes.ts`, `locales` by i18next, `subscribe` by `registerModules`, `scenario` by
`scenarios/check.ts`'s guarantee comparison. A field nothing reads is a comment with extra syntax.

#### What to skip on a first pass

| Skip                                                                 | Until                                                                                                        |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `src/infrastructure/adapters/*` (cache, queue, storage, mailer, pdf) | You need that specific capability. Each is self-contained.                                                   |
| `src/modules/account/*`                                              | It is the biggest and least typical module (JWT, cookies, sessions, tokens, 2FA, OAuth). Read `notes` first. |

### From `understand/defences/data-layer.md`

#### Secrets stored with the data

| Attack              | How it works                            | This boilerplate                                                                                                                                                                                                                |
| ------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Secrets in database | third-party tokens in plaintext columns | Session, reset and restore tokens are stored as sha256 digests; backup codes as salted `scrypt`; a TOTP device secret is AES-256-GCM under a versioned key — `src/infrastructure/security/hash-token.ts`, `account/two-factor/` |

### From `understand/start.md`

Every module publishes one, whether a sibling imports it or not — see
[Strategic DDD](../understand/strategic-ddd.md#_5-published-language-—-the-barrel) for why a convenience
barrel replaced the narrower "only what a sibling needs today" rule. A module with nothing to
publish yet still gets an empty one: `antibot` is that case, and an empty barrel forbids import as
surely as no barrel would, since there is nothing in it to reach for.

#### Where each topic lives

| Need                                                          | Go to                                                   |
| ------------------------------------------------------------- | ------------------------------------------------------- |
| Know how people stay signed in, and which of two ways to pick | [Two ways to stay signed in](../understand/sessions.md) |

### From `build/docker-and-podman.md`

#### What is implemented

| Area      | Current implementation                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App image | `docker/Dockerfile` two app targets (plus the internal `build` and the `docs` site): `dev` (Debian, glibc, a baked `mongod`, and Chromium where `src/modules/browser` is; the gate runs here — see [Running the gate in a container](products.md#running-the-gate-in-a-container)) and `runtime` (`node:26.13.1-alpine`, the only one that ships; Chromium for the `browser` module's PDF rendering, only where `src/modules/browser` is) |

#### The `integrations` profile is where a real consumer would go

Moved: [The `integrations` profile is where a real consumer would go](#the-integrations-profile-is-where-a-real-consumer-would-go).

#### How to think about the setup

- **Compose is the local truth**: one file wires together the app plus all sidecars needed for demos and local debugging.
- **The `app` container owns the seeding**, not you: its startup command is `docker/ensure-deps.sh && npm run db:bootstrap && npm run dev:docker`, so a fresh volume arrives furnished — [Which database am I looking at?](../build/run-locally.md#which-database-am-i-looking-at).
- **The Dockerfile is intentionally simple**: a `dev` stage for development and the gate, a lean Alpine `runtime` stage for what ships (Chromium only where `src/modules/browser` is: the Dockerfile tests for the folder), and compose decides runtime commands.
- **Podman is treated as a compatible local engine**, not a separate architecture.

### From `understand/request-flow.md`

#### Observability signals

Every request produces three independent signal streams in parallel with the flow above.

#### Fire-and-forget work

A promise nobody awaits (the verification mail after a signup, a cache write) has no caller left to
catch its rejection. `void p` does not change that: it only discards the value. The lint rule
`@typescript-eslint/no-floating-promises` runs with `ignoreVoid: false`, so `void p` is checked
like `p`.

#### Signals everywhere

[Winston](../operate/winston.md), [Prometheus](../operate/prometheus.md), [OpenTelemetry](../operate/opentelemetry.md), and [Grafana](../operate/grafana.md) make it easier to debug the same request from multiple angles. Each log line carries a `trace_id` that links back to the full trace in Grafana → Tempo.

#### The database branch is a safety net, not a substitute

Every controller ends its chain with a `.catch()` that calls `rejectDatabaseError`, so nothing
routinely relies on this branch. But a controller added later may forget one, and forgetting is
silent. `tests/fuzz/endpoints.fuzz.test.ts` walks every spec operation and is what catches the next
one. A malformed id is not that case: it is answered before the database by `requireId` and

### From `understand/tactical-ddd.md`

#### 2. Capabilities: the server answers what a client may do

So the server sends the answer. `Note.actions` and `User.actions` are computed per REQUEST, not
stored. `notes` is the minimal worked case: `Note.actions` is flags `{ publish, archive, unarchive, update, delete }` (one door per lifecycle event, like `User.actions`),
the events from the domain's table and the two keys asked of the kernel per row (`permitsOnRows`), so
the own-rows condition in `authorization.yaml` stays its only encoding. `User.actions` is the
account-side case: one flag per endpoint (`restore`, `activate`, `deactivate`…), assembled in
`users/services/actions.ts` from the caller's keys, `access`'s pure `mayChangeAccount` and the row's
own state, and only mapped by the presenter ([users](users.md#actions)):

### From `understand/defences/infrastructure.md`

#### Seeing it happen

| Attack                              | How it works                               | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Insufficient logging and monitoring | no audit trail, no alerts, logs unretained | Every 429 logs at `warn` and counts in `rate_limit_refusals_total`, audited or not — the limiters mount BEFORE the request logger, so a refusal short-circuits ahead of the only thing that would otherwise record it — `rate-limit.ts#refuseRateLimited`. A `security` alert group covers login, 2FA, audit-sink, 401/403 and limiter signals; every container's log files are size-capped. Auditable actions are a closed union the compiler enforces, and `tests/cross-cutting/audit-actions.test.ts` keeps two modules from claiming the same action. |

### From `build/weak-machines.md`

#### The depth knobs

| Knob                    | Default | Floor | Costs one                        |
| ----------------------- | ------- | ----- | -------------------------------- |
| `TEST_PROPERTY_RUNS_DB` | 40      | 5     | sequence of writes against Mongo |

#### Recipes

```bash
#### Let the runner size itself — the default, and usually right.
npm run test:integration

#### Pin it, when the runner's guess is wrong for this box.
JEST_SHARDS=12 npm run test:integration

#### Run ONE slice of a layer and nothing else (CI runs one per matrix job).
JEST_SHARD=2/4 npm run test:integration

JEST_WORKERS=1 npx jest path/to/one.test.ts

#### Give a layer a night's rigour instead of a minute's.
TEST_PROPERTY_RUNS=5000 npm run test:unit

#### Make the generative layers fit a very small machine.
TEST_FUZZ_RUNS=3 TEST_PROPERTY_RUNS_DB=10 npm run test:fuzz
```

### From `build/fork-tiers.md`

`backup-drill` and `deploy-drill` read no module, so they run in every repository. Add an output when another
job starts to need a module. Chromium is not an output: both image stages (`dev` and `runtime`) copy `src/modules/browser/module.yaml` when it exists and install Chromium only then, so every builder gets the same answer with no flag.

### From `understand/tactical-ddd-money.md`

#### Currency is an argument, not part of the type

A currency's minor unit is not always a hundredth (JPY has none, KWD has three), so
`toMinorUnits(value, currency)` and `toDecimalString(amount, currency)` take the code they convert
for. The `Money` brand itself carries no
currency, so `addMoney` cannot refuse a mismatch: a deployment is single-currency
(`NODE_DEFAULT_CURRENCY`), and a tag on the type would have one possible value.

### From `build/module-registry.md`

#### The one registry, and everything that reads from the folder

A module's demo records live in `scenarios/<name>.ts`, which exports a `moduleFixture`.
`npm run regenerate` discovers those files into `scenarios/module-fixtures.generated.ts`, so
there is no hand-kept list of these four: a module need not have demo data at all, and deleting the
file removes its entry. A `moduleFixtures` key naming a module `enabledModules` does not mount is a
compile error (`ModuleFixturesAreMounted` in `scenarios/check.ts`). What the API
actually answers for a seeded row is not published anywhere; it is checked directly, against a
real database, by `tests/integration/scenarios/shop.test.ts`.

### From `build/kubernetes-testing.md`

The two pods are picked by name because the frame names no pod: only a port-forward guarantees "another pod".
The NetworkPolicy check runs last, because a pod labelled `app` would join the
Service's endpoints. It needs a CNI that enforces policies: kindnet, kind's default, does, on rootless podman too. With every
policy deleted the same probes connect, so the check can fail.

### From `build/unit-testing.md`

#### File map

| Path                      | Contents                                                                                       |
| ------------------------- | ---------------------------------------------------------------------------------------------- |
| `tests/unit/scenarios/**` | The scenario registry's own logic — the guarantee checker, the named accounts, seed-row images |

### From `build/mutation-testing.md`

#### What a mutant actually is

Take a real line from this codebase:

### From `understand/runtime.md`

#### Read next

- [Layers](../understand/layers.md)
- [Scaling & graceful shutdown](../understand/scaling.md)
- [Security](../understand/security.md)
- [API overview](../build/api-contracts.md#rest-patterns-used-here)
- [Email & PDF rendering](../understand/email-and-rendering.md)

### From `build/start.md`

#### Run it

- [Getting Started](../build/run-locally.md)
- [Start a New Project](../build/new-project.md)
- [Docker & Podman](../build/docker-and-podman.md)
- [Pairing & Ports](../build/pairing-and-ports.md)
- [The demo profile](../build/demo-profile.md)
- [The flow runner](../build/flow-runner.md)

## Read next

- [Modules overview](./start.md) — the whole context map
