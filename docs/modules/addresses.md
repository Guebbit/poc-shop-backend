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

- **An attack** — a forged signature, a malformed value, a revoked `sk_` key — is a stored audit row, a log line and a `security_events_total` count. A revoked key's row names the key (`actorCredentialId`, the public `sk_` + 8 characters), since its secret was right.
- **Everything else** — an expired, revoked or idle session, an expired key, a key whose minter cannot sign in (`suspended`), or no credential at all on a protected route — is a structured log line (`security.unauthorized`, with the reason, route, method and address, never the token) and, for a stale one, an `auth_stale_credentials_total` count. No row. The line of a suspended person's key says which key it was; it comes back with the person, so it is not an attack.

`skipSuccessfulRequests` is on: a user who signs in correctly has spent nothing, so a shared address
(an office, a school, CGNAT) does not lock its own users out for succeeding. Only failures count,
which is exactly the signal worth limiting.

**A fourth budget, same shape as the third.** `uploadLimiter` guards every route that accepts an
image (`upload.single('imageUpload')`, across `products`, `users` and `account`). The cost here
isn't a spam email, it's CPU: each upload feeds the `worker.image.digest` pipeline —
decode/strip-metadata/resize/re-encode via `sharp` — which runs inline when no broker is
configured, and one at a time per worker (`prefetch: 1`) when one is. Like `submissionLimiter`,
`skipSuccessfulRequests` is off: a well-formed upload is the expensive case, not a rejected one.
Default `NODE_UPLOAD_RATE_LIMIT_MAX=20` — generous enough for someone editing several product
images in a row, well under the global brake. Keyed on the UPLOADER, not the address: the api-key
credential, else the signed-in account (`getAuth` has resolved one by the time an upload route runs),
else the address block. A session behind a proxy pool does not get 20 per address, and staff behind
one office NAT do not share 20.

**The last two are keyed on a credential, not an address.** `mfaChallengeLimiter`
(`POST /account/login/2fa`) and `mfaSendLimiter` (`POST /account/login/2fa/send`) both bucket on a
keyed HMAC of the challenge token (`pseudonymise`) rather than the caller's IP. That is the only key that bounds guesses
against one login: an IP or account key lets a distributed attacker rotate addresses, while the
challenge is the thing being attacked. Both windows are 600s, the longer of the two challenge
tiers, so a window can never end before the challenge it bounds.

A request naming no `challenge` at all — a forged or malformed body — has nothing to hash, so it
falls back to the caller's address BLOCK instead of one shared bucket: a shared bucket would let
any two such callers exhaust the same budget, which bounds neither of them against a live
challenge.

**A sixth, also keyed on a credential.** `apiKeyLimiter` bounds a request authenticated via
[an api-key](orders.md#machine-to-machine-credentials), keyed on the credential itself rather than the
caller's address — a partner behind one NAT is one caller, and ten partners behind one CDN are ten,
which an address-keyed budget can't tell apart. Run from inside `getAuth`'s credential branch
rather than mounted on any one route, so every route reached through `getAuth` gets it for free; it
layers on top of the address-keyed global brake. That brake runs first, before anyone is known,
and refunds a request once its response finishes if a key resolved for it: partners sharing one
exit address (a corporate NAT, an automation service) get 120 each, and a fake `Bearer sk_` header
earns no refund, so anonymous and fake-key traffic stays at 100 per address. "Resolved" is the
test, not the status code.

```
RateLimit-Policy: "global";q=100;w=60, "credentials-identity";q=10;w=900, "credentials-address";q=30;w=900, "credentials-block";q=100;w=900
RateLimit: "global";r=97;t=41, "credentials-identity";r=9;t=880, "credentials-address";r=29;t=880, "credentials-block";r=99;t=880
```

#### Identity- and block-keyed budgets — signup, password reset, the contact form

A residential-proxy pool costs about $20 for millions of addresses, and a single IPv6 customer is
allocated 18 quintillion of them. A budget keyed on one address bounds almost nothing against
either — which mattered nowhere more than the three routes above whose abuse is a well-formed
request repeated, not a failed one.

**Every one of these budgets is three, not one**: identity (the submitted email, normalised
and hashed like `identityOf`), single address, and address BLOCK — an IPv4 /24, an IPv6 /48 (the single-address key masks IPv6 to the library's /56, so the block is the wider bucket on both families).
`contactLimiters` adds the same two dimensions (email and block) on top of `submissionLimiter`, which is the address one. The
block dimension also extends `credentialLimiters` itself, so login gets the same third bucket.
A dual-stack listener reports an IPv4 caller as `::ffff:a.b.c.d`, so the key is built by unmapping
FIRST (`ipKeyGenerator`) and masking the IPv4 result to its /24 after; masking before would leave
every mapped caller in a bucket of one.

Three independent buckets, not one key built from all three fields: varying any single one of
identity, address or block gets a caller a fresh budget on the other two dimensions, but never on
all three at once — which is the property that makes a proxy pool, or a pool of freshly-registered
mailboxes, cost something rather than nothing.

#### Mail to one mailbox — the victim's budget

Every budget above bounds a CALLER. A mail bomb is bounded by its VICTIM: signup, password reset,
email change, both resends, and a data export can each be pointed at a stranger's address, and `victim+1@x`,
`victim+2@x`, … each look like a new address to a budget keyed on the submitted string.

- **Canonical:** lowercase, the `+tag` dropped, dots dropped for Gmail (and `googlemail.com` read as
  `gmail.com`) — `canonicalMailbox`. For budgets only: storage and uniqueness are untouched, since
  `a@x` and `a+shop@x` are legitimately two accounts.
- **A day, not a minute:** `NODE_MAIL_RECIPIENT_RATE_LIMIT_MAX` (10) per 24 hours, so a slow drip is
  caught too.
- **Two doors:** a middleware where the body names the address (signup, reset), and a charge inside
  the service where the server picks the recipient (verification resend, pending-email resend, an
  email change to a new address). Both count in one store, so one budget has one tally.
- **A refused charge sends nothing and saves nothing:** `429`, with `Retry-After`; an email change
  leaves `pendingEmail` as it was.
  Either door counts the refusal in `rate_limit_refusals_total` and audits it
  (`security.rate_limit_hit`), whoever asked.
- **Not canonicalised, accepted:** a catch-all domain and a sub-address separator other than `+`
  (`victim-1@x`) still read as a new mailbox, so each gets a fresh `mail-recipient` bucket. The
  address and block budgets above still bound it.

### From `build/demo-profile.md`

The routes are unauthenticated on purpose. `npm run demo` binds loopback beside an in-memory database it created seconds earlier. [`npm run e2e:live`](shop.md#the-live-entry) has real services behind it, so it refuses to start unless `NODE_ENV` is `development` or `test`, `NODE_E2E_RUN` is set and `NODE_HOST` is a loopback address. No deployment mounts them: the code is outside `src/`, and `scenarios/run-server.ts` and `scenarios/run-live.ts` are the only callers that pass it.

None of them keeps an address book of its own seeding: staff and administrators do not shop, so
no persona above needs a billing address to check out. The second customer a two-customer journey
needs is `secondUser`, whose book holds one default entry. The orders in the dataset all belong to the
customer base; the operator, the staff and the owner own none.

It starts Garage, carries the fixture images in (`db:sync-media`), puts `docker/proxy/edge.dev.Caddyfile` on
`127.0.0.1:3000` and the backend (`e2e:live`, `NODE_MEDIA_DRIVER=s3`, plus the two workers) on `3001`. The
frontend's reset goes through the edge too. Before the specs it checks that a seed image comes through the
edge byte for byte and from the bucket, and that the host's LAN address refuses the edge.

### From `understand/data-retention.md`

#### The previous email after a change

A confirmed email change keeps the old address in `previousEmail`, for one purpose: the 7-day undo
link mailed to that old address. When the link lapses the purpose is over, so the address goes.

The states are in [Proving an address](account.md#proving-an-address).

### From `understand/data-protection.md`

#### Data Protection

Any deployment serving people in the EU/EEA is in scope from its first signup: this processes
email, username, phone, postal addresses with names and phone numbers, IP addresses, user-agents,
order history, and payment metadata.

- `GET /audit?actor=<id>` — everything one account did or had done to it.
- `GET /audit?action=<action>` — every occurrence of one action across accounts, for
  the audit vocabulary each module owns (`account/audit.ts`, `users/audit.ts`, …). `auth.login`,
  `admin.user.erased` and `auth.data_export.downloaded` are usually the first three worth checking.
  `GET /observability/audit` is the incident feed only (security refusals, failed sign-ins), not
  this full ledger.
- `GET /audit?credential=sk_…` — everything one API key did, by its public name; the question for a
  leaked key, and the way to find what it left running.
- `since` and `until` on any of these bound the incident window: `(since, until]`, so two windows
  that meet at one instant share no row and miss none.
- The Winston log lines in Loki (the actor is `user.id`, the address `client.address`; see
  [Winston](../operate/winston.md#field-names-in-the-log-line)), same actor or time window, once the queryable collection's
  180-day window (`NODE_AUDIT_RETENTION_DAYS`) is not enough — Loki's own retention is longer or
  shorter depending on how the stack is configured, see [ops: Data retention](../reference/ops.md#data-retention).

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

| Files                                                                          | The flow                                                      |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| `signup.ts`, `login.ts`, `logout.ts`, `refresh.ts`                             | getting in, getting out, staying in                           |
| `password-reset-request.ts`, `password-reset.ts`, `password.ts`                | asking for a reset link, spending it, changing                |
| `account-deletion.ts`, `purge-deletions.ts`                                    | locking the account, restoring it, and erasing it at the end  |
| `email-change.ts`, `verification.ts`, `profile.ts`                             | the address, its proof, and the other profile fields          |
| `two-factor-enrollment.ts`, `two-factor-challenge.ts`, `two-factor-lockout.ts` | `twoFactorService`: managing factors, the login step, the cap |
| `two-factor-outcomes.ts`                                                       | internal: what the 2FA flows say back                         |

### From `understand/authorization.md`

So a staff role lists only the staff sets it adds, and the audience roles in
`shared/rules/authorization-roles.yaml` hold every own-rows rule of the deployment. A rule an account holds
twice would say one thing in two places, so `tests/unit/kernel/permissions.test.ts` refuses a staff
role that lists an audience rule. Verifying an address is one write (`verifiedAt`), with nothing to
promote; an operator who types an address in sets it the same way.

### From `understand/idempotency.md`

The lock is one atomic insert against a unique index on `(key, caller)`. Whoever's insert lands
first runs the handler; every other insert collides with `E11000`, and that collision — not a
second lookup — is what decides which of the outcomes above a retry gets. An `in_flight` record
older than five minutes belongs to an attempt taken to be dead; a retry takes it over with a
conditional update, so of two racing retries exactly one wins. An ordinary key then runs the
handler again. A do-not-retry key never does: see below. "Caller" is the
authenticated account id, or the request's address for a public route with no account yet
(signup, the contact form) — scoping by caller is what stops one person from reading another's
cached reply merely by guessing or observing their key.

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

A language is addressed by its tag, so its `If-Match` is keyed by the tag (case-insensitive: `pt-br`
is `pt-BR`), while the counter lives on its row. Switching it on or off moves the edit counter and
`updatedAt`, so an open name form is refused after a toggle; writing a dictionary entry moves
neither.

### From `understand/data-retention-accounts.md`

A banned account is minimised like any other: minimising drops data and deletes nothing, so a ban is no
reason to keep the address book.

### From `understand/defences/business-logic.md`

#### Who the server derives, and who the client supplies

### From `build/concurrency-testing.md`

#### `Promise.allSettled`, never `Promise.all`

The whole point of a race is that some participants lose, and **losing is the correct outcome**: nine of ten signups for one address must fail.

#### Two things that quietly make these tests worthless

**Rate limiting.** `credentialLimiters` is mounted on login, `/password/reset/confirm` and `/restore`. It is a set of four budgets — one per account named, one per address calling, one per address block and one per device — and only failed attempts spend any of them. Signup has its own budgets, `signupLimiters`, and every request counts there, because the abuse it guards against (a Sybil account) is a successful 201. At the shipped budgets a ten-participant signup race sits close to the per-address `signupLimiters` limit and twelve starts returning 429s, so `tests/support/setup-environment.ts` raises them all — raising one alone just moves which of them the suite trips over.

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

| Attack                             | How it works                                                        | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sensitive data in logs             | request bodies, tokens, card numbers written verbatim               | Two separate policies, kept separate on purpose. Credentials are REPLACED — never hashed-and-kept: by exact name (`SENSITIVE_FIELDS`, kept in `infrastructure/adapters/log-scrub.ts` so the log and the span read one list: `key`, `linkUrl`, `challenge`, `verifier`, `iban`, ...) and by fragment anywhere in the name (`SENSITIVE_KEY_FRAGMENTS`: `password`, `secret`, `token`, `signature`, `otpauth`, `backupcode`), so `resetToken` and `passwordPolicy` both go. A credential's own shape is hidden in every string wherever it sits, whatever the key: an API key (`sk_` + 8 + `_` + 43 characters) or a session id (`ses_` + 43) loses its secret part and keeps its prefix, so the public name of a key (`sk_a1b2c3d4_[REDACTED]`) still says which one to revoke. It holds in `plain` mode too, and covers a request path in a headline or an audit row's `metadata.route`. Never a bare `code`, and no broad `code\|key\|link` pattern: it would eat `statusCode` and `idempotencyKey`. `PERSONAL_FIELDS` (`email`, `ip`, `phone`, `street`, `zip`, `fullname`) are HASHED by default, so a trace stays followable; a mail recipient is logged under `email`, and `to` stays readable as a transition key. No top-level `stack` outside a relaxed environment; a body-parser error logs its `type` only, an error is scrubbed once, in the logger's serializer (`serializeError`), so every path gets it: a Mongo error keeps its name, code and stack frames (never its message), a mail-transport error keeps its codes and loses the SMTP server's reply, and the email and IP addresses left in any other message or headline are replaced by the same keyed digest the `email` field gets, lowercased first so the two correlate. A span's error text is cut the same way before export (type only outside development and test). An Error passed as log metadata (`logger.error('text', error)`) is put back under `error` before the scrub, so winston's own merge of its fields cannot carry a Mongo `errmsg` past it. A span's caller address follows the same `NODE_LOG_PERSONAL_FIELDS` mode as the log's `ip` (digest, `[REDACTED]` or plain), and the `email`, `code` and `state` query parameters (`traceUrlSecrets`), with every parameter whose name the log hides (`api_key`, `access_token`), by `REDACTED` (the OTel `url.query` marker, used in `url.path` too; `[REDACTED]` everywhere else), a key's or session id's shape hidden in the path (`url.path`), a parameter name or a value, with an email or IP address in the value of any other parameter replaced by the same stand-in (both pinned by the `kind: traceUrl` rows of the shared cases). A non-database error keeps `code`, `errno`, `syscall` and `status` (`serializeError`'s allowlist), nothing else it carries. Every log line carries the active span's `trace_id` and `span_id`. An email job logs its `templateName` — `infrastructure/adapters/logger.ts`, `infrastructure/adapters/log-scrub.ts`, `infrastructure/runtime/span-scrub.ts`, `app/error-handling.ts` |
| Log exposure                       | a log viewer without auth; logs in a public bucket                  | Logs go to stdout; where they are shipped is the deployment's. The SSE stream that exposes process metrics requires `read:ObservabilitySnapshot` — see [Real-time](../understand/defences/real-time.md).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Metrics / health endpoints exposed | `/metrics` or `/health` with dependency detail on the public origin | `/metrics` is behind `NODE_METRICS_TOKEN`, compared with `timingSafeEqual` and DENIED by default when unset — `metrics-scraper.ts#isMetricsScraper`. The detailed overview sits behind a permission key; the bare liveness probe is deliberately public and says nothing but "up".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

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

| Attack                             | How it works                  | Owner, and what this repo does about it                                                                                                                                                                                                                                                                                       |
| ---------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No WAF / rate limiting at the edge | every request reaches the app | Partly closed here: a global per-address burst brake (`infrastructure/http/middlewares/rate-limit.ts`) plus credential-specific budgets (`account/rate-limits.ts`). The edge half, and the hop-count trap that comes with adding one, is [Edge rate limiting](../operate/deployment-hardening.md#edge-rate-limiting-and-waf). |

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
