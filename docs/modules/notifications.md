---
type: concept
audience: [developer]
---

# notifications

A per-user inbox: messages that stay until the owner deletes them, fed by domain events and pushed live over SSE.

::: tip At a glance
**Owns** — the per-user inbox: one row per message, kept until its owner deletes it.
**Depends on** — [`tasks`](./tasks.md) and [`webhooks`](./webhooks.md) for the event names it listens to; [`access`](./access.md) and [`users`](./users.md) to find who a work notice is for.
**Breaks if you change** — [`shop-tasks`](./shop-tasks.md), which writes the shop's notices and digest rows through this module's service. A producer that only announces an event never calls in.
:::

## Its neighbourhood

<!-- module-graph:notifications:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    notifications["notifications<br/><i>this module</i>"]
    access["access"]
    shop_tasks["shop-tasks"]
    tasks["tasks"]
    users["users"]
    webhooks["webhooks"]

    shop_tasks --> notifications
    notifications --> access
    notifications --> tasks
    notifications --> users
    notifications --> webhooks
    tasks -. "task.assigned" .-> notifications
    tasks -. "task.due_soon" .-> notifications
    tasks -. "task.opened" .-> notifications
    tasks -. "task.overdue" .-> notifications
    webhooks -. "webhook.subscription_auto_disabled" .-> notifications

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class shop_tasks supporting;
    class access,tasks,users,webhooks generic;
    class notifications centre;
```

<!-- module-graph:notifications:end -->

## The story

A webhook endpoint is switched off after too many failures. This module is where the people who
can fix it are told: a row in a per-user inbox that stays until the user deletes it.

Two kinds of message exist, and only one lives here.

|             | Toast                    | Notification                         |
| ----------- | ------------------------ | ------------------------------------ |
| Lives in    | the page's memory        | the database, one row per user       |
| Lasts       | seconds, or until closed | until the owner deletes it           |
| Who sees it | anyone, guests too       | the signed-in owner, on every device |
| Written by  | the frontend             | this module, from a domain event     |

The backend stores a **code and its params, never the sentence**. The frontend translates the code
from its own locale files, like every other API code, so a row survives a language change and this
backend keeps no copy in step with the UI.

`Notification` is a discriminated union on `code`, and each variant types its own `params`. This
module's own codes are the staff work notices, under `notifications.staff.*`:

| `code`                                 |
| -------------------------------------- |
| `notifications.staff.webhook-disabled` |
| `notifications.staff.task-opened`      |
| `notifications.staff.task-due-soon`    |
| `notifications.staff.task-overdue`     |
| `notifications.staff.task-assigned`    |
| `notifications.staff.outbox-dead`      |

Each code's `params` are the union of the contract (`Notification` in `src/modules/notifications/openapi.yaml`).

A module that sits on top adds its own variants to the union by contract fragment. The shop does:
its buyer messages (a cart line removed, a delayed preorder, a lost parcel, a stock alert) and its
staff notices are in [shop-tasks](./shop-tasks.md#the-notices), under `shop-tasks.*`.

The stored `params` is `Mixed` in Mongo, but the document type is the same union
(`NotificationBody` in `model.ts`), so a writer cannot pair a code with another code's params and
the presenter builds each variant without a cast. The SSE `notifications.created` payload is the
same union.

## The pipeline

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 55}}}%%
flowchart LR
    W["webhooks<br/><i>endpoint auto-disabled</i>"] -. "webhook.subscription_auto_disabled" .-> N["notifications<br/><i>one row per person</i>"]
    T["tasks<br/><i>opens, hands over, passes due</i>"] -. "task.opened · task.assigned · task.due_soon · task.overdue" .-> N
    S["shop-tasks<br/><i>the shop's notices and digest</i>"] -->|"create / notifyStaff / writeSummary"| N
    N --> DB[("notifications")]
    N -->|"SSE"| B["open tab<br/><i>the bell</i>"]
    B -->|"GET /notifications<br/>on load, reload, reconnect"| N
    B -->|"read-all · delete · delete all"| N

    classDef own fill:#ede9fe,stroke:#7c3aed,color:#111827;
    classDef peer fill:#dbeafe,stroke:#2563eb,color:#111827;
    class N,DB own;
    class W,T,S,B peer;
```

## More than one process

A tab is held by exactly one process: the copy that accepted its `GET /notifications/stream`. The
write it must hear about can happen in any other: another copy, or the cron
container's sweep, which holds no streams at all. So a frame is published as well as written.

```mermaid
sequenceDiagram
    participant W as writing process
    participant R as Redis pub/sub
    participant O as every other process
    participant T as open tab
    W->>W: write to its own streams first
    W->>R: publish {origin, userId, event, payload}
    R->>O: the message
    O->>O: skip it if origin is its own
    O->>T: write the frame to that user's streams
```

| Situation                       | What happens                                                                                                      |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| No Redis configured             | Local only, exactly as on one process. A tab on another process sees the change at its next `GET /notifications`. |
| Redis unreachable on publish    | The write is already done; the frame is dropped for the other processes and one warning is logged.                |
| A subscriber connection is lost | Every stream of that process ends with a jittered `retry:`; each client reconnects and re-reads its inbox.        |
| A tab opens while Redis is down | It is served locally. The subscriber is retried by the next stream that opens.                                    |

- **One channel, filtered locally.** Every process receives every frame and keeps only its own users'.
  A channel per user would cut that traffic, at the price of a subscribe and unsubscribe on every first and last
  tab; it is the step to take if the volume ever matters.
- **Not a queue.** Pub/sub keeps nothing: a frame published while a process was disconnected is gone.
  That is why a lost link ends the streams instead of resuming them.
- **Which Redis.** The cache one (`NODE_REDIS_URL`), under `NODE_REDIS_CACHE_PREFIX`. Pub/sub stores no
  keys, so the cache's eviction never touches it. The limits instance is for counters that must be
  isolated, not for traffic. See [Live messages between copies](#live-messages-between-copies).
- **Job processes.** A job that writes a notification connects to Redis for the publish and closes it
  with its database connection, so a cron run still exits.

## Work notices for staff

Some rows are not about the reader as a person but about work that needs doing: `audience: staff`.
They share the table, the stream and the bell with a person's own messages, so there is one feed,
one cap logic and one erasure path.

```mermaid
flowchart LR
    E["a producer's event<br/><i>task.opened<br/>webhook.subscription_auto_disabled</i>"] -.-> R["staff-routing<br/><i>code → sets, mail class</i>"]
    R -->|"who holds the sets?"| AC["access<br/>membersHolding"]
    AC -->|"who can act today?"| U["users<br/>staffContacts"]
    U --> W[("one row per person<br/>per situation")]
    W -->|SSE| B["the bell"]
    W -->|"mail: now"| M["mail queue"]
    B -->|"GET /notifications"| F{"reader still holds<br/>the sets?"}
```

- **Routing is one table.** `src/modules/notifications/staff-routing.ts` maps each code to the permission sets whose holders
  do that work, whether it mails, and its severity. Administrators (any unrestricted role, by
  property) hear everything; an empty list of sets means administrators only.
- **Who can act.** Of the members found, only live, enabled accounts with an authenticator app armed
  are told: without one their staff role is withheld and they could not do what the notice asks.
- **Mail is the exception.** `now` only where someone must act soon (money, a legal clock,
  security); every other code is the bell alone. There are no per-person mail preferences: the
  choice is made once, in the table. A `now` mail is short: what happened and a link, in the
  recipient's own language, with ids and dates only (no buyer address, no name).
- **Links are shared data.** The staff screens a notice points at are `staffPages:` rows of
  `shared/rules/frontend-links.yaml`, each declared by the module that sends the notice (this module's own is `webhookSubscription`, in its `frontend-links.yaml`), which the frontend's router spec walks; the code-to-screen
  mapping stays in `staff-routing.ts`. A dead event carries no link from the backend: the frontend maps the event's first segment to a screen itself.
- **Once per situation.** Each row carries a `dedupeKey` (`<kind>:<entity>`) under a unique
  `{ userId, dedupeKey }` index, so a redelivered event writes nothing, pushes nothing and mails
  nothing a second time.
- **Read at read time.** The row stores the sets that earned it; `GET /notifications` shows it only
  to a member of the same site who holds one of them _now_. A role taken away hides the notices
  without a write; a promotion shows only what was written after it. `read-all` and delete cover
  both kinds.
- **Retention.** Work notices have their own cap (`NODE_NOTIFICATIONS_STAFF_MAX_PER_USER`) and a TTL
  (`NODE_NOTIFICATIONS_STAFF_TTL_DAYS`), so a flood of them cannot push a person's own messages out.
- **This module's codes.** `notifications.staff.webhook-disabled` (bell only),
  `notifications.staff.task-opened` (mail `now`: a person waits), `notifications.staff.task-due-soon`
  (mail `now`, once, three days before the due date of an open task; the same people. Of the
  contact messages only a privacy request: bell, plus one mail to the main mailbox), `notifications.staff.task-overdue`
  (mail `now`, once, when that task passes its due date unclosed; the same people),
  `notifications.staff.task-assigned` (bell only, the assignee alone) and
  `notifications.staff.outbox-dead` (bell only, administrators: the kernel's `outbox.event_dead`
  fact, a plain emit because an outbox row about the outbox could itself die). The four task events
  reach `notifications` through the [outbox](../understand/outbox.md), so a failing handler is retried;
  each handler dedupes on its key (`task-opened:<id>` and so on).
- **The shop's codes.** `shop-tasks.staff.*` register their own route with each call, so the table
  above is not theirs: see [shop-tasks](./shop-tasks.md#the-notices) for their sets and mail class.
  One of them, `shop-tasks.staff.outcome-unknown` (mail `now`), is written in-process from the
  idempotency ledger when a refund, a ship or a stock write has a key whose outcome is unknown.
- **Task notices.** The task codes name their sets per notice (`per-notice` in the route
  table): the set of the opened task's kind. Params are the task id, its kind and a contact
  message's category, nothing the visitor typed. A contact message is the bell's alone for each
  person (`notifyTaskStaff` turns `email` off for the kind `contact`, on `task-opened`,
  `task-due-soon` and `task-overdue`): it is answered from the main mailbox, which the tasks module mails every time
  ([`tasks`](./tasks.md#who-is-told)). Account-review and export-failed keep their mail. The
  words for a task's kind and category (`tasks.task-kind.*`, `tasks.task-category.*`) live in the
  `tasks` locales, contributed by `notifications` and `shop-tasks` for the kinds they add.

## Summary rows

Some work is not an event but a count of what waits. A **summary row** is one notice per person per
code whose `dedupeKey` is its code, so a re-run replaces it instead of piling copies. This module
holds the primitives (`writeSummary`, `clearSummary`, `staffRecipients`); the jobs that count, the
codes and the digest mail are the shop's: see [the staff digest](./shop-tasks.md#the-staff-digest).
A summary row's params carry `work`, the filtered list path the bell opens.

## What decides what

- **Who reaches the inbox.** Only domain events, or a module that sits on top calling the
  service. A producer knows whose records are concerned and says so; `notifications` never works
  that out from a bare fact. The shop's buyer messages are described in
  [shop-tasks](./shop-tasks.md#the-notices).
- **The cap.** The newest `NODE_NOTIFICATIONS_MAX_PER_USER` rows are kept (default 100); a write
  past that deletes the oldest. Without it one bulk delete can flood an inbox, and the inactivity
  reaper is off by default. GDPR (Art. 5(1)(e)) does not ask for an expiry here: the rows die with
  the account.
- **Read state.** `readAt` is set by `POST /notifications/read-all`, which the bell calls when it
  opens. The badge counts the unread; deleting is separate.
- **Delete is a hard delete.** One field fewer, and no "dismissed but still stored" personal data.
  Another user's id answers the same 404 as one that does not exist.
- **Live push.** `GET /notifications/stream` is Server-Sent Events, keyed by user, authenticated by
  the refresh cookie because an `EventSource` cannot send a header. A signed-in account is enough:
  the module declares no permission rule, since no signed-in account can lack its own inbox. It carries only what happens
  while a tab is open; `GET /notifications` is still how a tab starts. A frame reaches the tabs
  held by OTHER processes too, over Redis pub/sub
  ([more than one process](#more-than-one-process)); without Redis it stays in the process that
  wrote it, as the observability stream always does.
  Held streams are capped per account and per process (`NODE_SSE_MAX_STREAMS_PER_USER`,
  `NODE_SSE_MAX_STREAMS`): the extra tab is refused with 429 (or 503 when the process is full) and
  `Retry-After`, and still sees new items on its next fetch. See
  [denial of service](../understand/defences/denial-of-service.md).

## Personal data

A notification can name a person's records, so it is personal data: it is in the account
export (`personalData.collect`) and removed with the account (`personalData.erase`, inside the
hard-delete transaction). A staff member's work notices are exported as a kind and a date only
(`staffNotifications`): their facts name other people's accounts and orders.

## Configuration

| Variable                                | Default | What                                |
| --------------------------------------- | ------- | ----------------------------------- |
| `NODE_NOTIFICATIONS_MAX_PER_USER`       | `100`   | Newest notifications kept per user  |
| `NODE_NOTIFICATIONS_STAFF_MAX_PER_USER` | `200`   | Newest work notices kept per person |
| `NODE_NOTIFICATIONS_STAFF_TTL_DAYS`     | `30`    | How many days a work notice lives   |

## Moved here from the shared pages

What the shop said in the shared pages that is about this module. Each part names its source page, which now carries the text every tier shares.

### From `understand/data-retention.md`

| Question                           | Answer                                                                                                                                                                                                                                                                                    |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| How long is a mail kept?           | 24 months from arrival, the same window as a task. The operator deletes older mail every month (a mail rule can do it)                                                                                                                                                                    |
| What happens at an erasure?        | By any door (admin hard delete, the purge, the inactivity erasure, a restore replay), the shop deletes the person's messages, then mails the mailbox ONE notice with their `[#ref]`s only. Staff delete the matching mails: [the guide](../use-the-shop/support.md#mailbox-after-erasure) |
| What do the provider's backups do? | They age out on the provider's own schedule, which the Art. 28 processor contract states                                                                                                                                                                                                  |

### From `understand/data-protection.md`

A staff-created account's first mail, the setup link, links the Terms and the privacy notice: that
mail is the first communication with a person whose data came from someone else (Art. 14(3)(b)).
The privacy notice is information, not something to accept; only the Terms carry a tick.

#### Breach runbook (Art. 33 — 72 hours)

```mermaid
flowchart TD
    D["Detection<br/><i>alert, report, or audit review</i>"] --> C["Contain<br/><i>revoke sessions, rotate secrets</i>"]
    C --> S["Scope<br/><i>which records, which subjects, since when</i>"]
    S --> A{"Likely risk<br/>to subjects?"}
    A -->|no| R["Document internally<br/>Art. 33(5) — no notification owed"]
    A -->|yes| N["Notify the supervisory authority<br/>within 72h of becoming aware"]
    N --> H{"High risk?"}
    H -->|yes| U["Also notify affected subjects<br/>Art. 34"]
    H -->|no| R2["Document, no subject notice owed"]

    classDef step fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef gate fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef out fill:#fee2e2,stroke:#dc2626,color:#111827;
    class D,C,S,U step;
    class A,H gate;
    class R,R2 out;
```

### From `understand/idempotency.md`

- **The key is required.** No header is a 400 `IDEMPOTENCY_KEY_REQUIRED`. The contract parameter is
  `RequiredIdempotencyKeyHeader`; the IETF draft makes a missing key on a non-idempotent write a
  client error. A request-contract case walks every operation the spec marks with it and sends none.
- **A takeover never runs the handler.** Past the five-minute lease the first attempt may have
  committed (a crash after the commit, a process killed before the done-mark was written). The retry
  that wins the takeover answers a stored `409 IDEMPOTENCY_OUTCOME_UNKNOWN`: every later retry
  replays it, and nothing runs again. The client re-reads the subject and, only if a human decides
  to, sends the operation again with a NEW key. If the record vanishes twice under TTL reclaim, a
  do-not-retry key answers `409 IDEMPOTENCY_IN_FLIGHT` instead of running uncaptured.
- **Staff are told once.** The ledger calls a registered sink (`registerOutcomeUnknownSink`, the way
  `registerAuditSink` works: `infrastructure` cannot import the module that writes the notice).
  `shop-tasks` installs it. It names the subject in words (the order's number for a refund or a
  ship, the product's name for stock), writes the work notice
  `shop-tasks.staff.outcome-unknown` to the holders of the route's permission set and mails them
  now. The notice is raised in-process, never through the outbox, so the mail does not wait for the
  relay. One notice per stuck ledger record (`dedupeKey` = caller + key), however often it is
  retried. A failed done-mark on such a key is logged at `error`, not `warn`.

### From `understand/security-decisions.md`

A stream of the caller's own data (`GET /notifications/stream`) asks no rule, only a signed-in
account, so it mounts `requireSessionViaCookie`: the same cookie check, no rule. Its 30-second
re-check, `stillSignedInViaCookie`, ends the stream on revocation or a ban just as the rule version
does.

### From `build/asyncapi-workflow.md`

A server travels with the section whose channels bind to it — `sseLocal` is declared in the
observability module, `sseNotificationsLocal` in the notifications one, `rabbitmqLocal` in `asyncapi.workers.yaml` — which is what keeps the broker
out of the public bundle without a second list to maintain.

#### Servers declared

| Name                    | Protocol | Purpose                           | Declared in                               | In the public bundle |
| ----------------------- | -------- | --------------------------------- | ----------------------------------------- | -------------------- |
| `sseNotificationsLocal` | `http`   | Per-user notifications SSE stream | `src/modules/notifications/asyncapi.yaml` | yes                  |

Two families are outside it: worker queues are imperative commands (`worker.email.send`), and SSE channels are `<stream>.<event>` (`notifications.created`, `observability.metrics.updated`, `observability.heartbeat`).

#### Realtime event names

All SSE and queue names used at runtime come from the `OBSERVABILITY_CHANNELS` and `WORKER_CHANNELS` constants generated into `src/types/asyncapi.generated.ts` — the SSE frame names in `src/modules/observability/services/stream.ts` (and the notifications module's own stream), the queue names in `src/infrastructure/adapters/queue.ts`.  
There are no handwritten duplicate string constants — `asyncapi.yaml` is the single source of truth.

### From `understand/defences/authorization.md`

#### The list: the row-level security equivalent

| What                                                                           | Where it is held                                       |
| ------------------------------------------------------------------------------ | ------------------------------------------------------ |
| Writes with no id (`POST /notifications/read-all`, `DELETE /account/sessions`) | `OWNED_WRITE`: A acts, B's rows read back as they were |

### From `understand/redis-cache.md`

#### Live messages between copies

One use of Redis here is not a cache: pub/sub, in `src/infrastructure/adapters/pubsub.ts`. Its only
user today is the notifications stream, because a held SSE connection belongs to one process and
the write it must report can happen in another
([how it works](notifications.md#more-than-one-process)).

### From `understand/defences/crypto-and-secrets.md`

#### Cryptography, secrets and transport

Secrets, keys and TLS. The defining property of this family: **failures are silent.** Bad
authorization throws a 403 someone notices; a fixed IV, a fast password hash or a non-constant-time
compare all work perfectly, pass every test, and cost you everything on the day of a dump.

### From `understand/rabbitmq.md`

#### Urgent mail

A message has no priority. The few mails a person is sitting on a screen waiting for (the
verification link, the password-reset link, a two-factor code, the export-ready link, the
account-deletion link) go to their own queue, `worker.email.urgent`, with its own consumer, so a
backlog of ordinary mail is never ahead of one. `enqueueEmail(request, template, data, { urgent: true })`
picks the queue; security notices (a password changed, an email-change undo link) stay on
`worker.email.send`. The contract is
[`asyncapi.workers.yaml`](../../shared/contracts/asyncapi.workers.yaml).

### From `understand/defences/real-time.md`

#### Real-time and messaging

Two surfaces here, both Server-Sent Events: `GET /observability/events`
(`read:ObservabilitySnapshot` only) and `GET /notifications/stream` (a signed-in
account, no rule; each frame routed to the one user it is about). SSE rather than WebSocket is itself the design
decision most of this page rests on.

#### What travels on it

| Attack                         | How it works                                               | This boilerplate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Broadcast leakage              | room or topic scoping errors fan a message too widely      | The observability stream carries PROCESS metrics only: request volumes, error rates, latency, uptime, heap — no user data — `modules/observability/services/stream.ts`. The notifications stream does carry user data, so it never broadcasts: connections are held in a map keyed by user id and a frame is written only to the connections of the user it is about — `modules/notifications/services/stream.ts#publishToUser`. Across processes the same frame travels over Redis pub/sub carrying its user id, and a receiving process delivers it only to that user's own connections                                                                                                                                 |
| Message injection              | the server trusts message payloads with no per-type schema | One-way by construction: the server writes, the client never sends — `stream.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Message flood                  | DoS through the socket, with no per-connection limit       | Same answer for inbound. Outbound volume is bounded by the metrics sampling interval, not by the client. The number of held streams is capped per account and per process (`NODE_SSE_MAX_STREAMS_PER_USER`, `NODE_SSE_MAX_STREAMS`): the extra open answers 429 or 503 with `Retry-After`.                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Stale connection authorization | rights revoked, but the socket lives on                    | Re-checked every 30 seconds by `stillHoldsRuleViaCookie` (observability) or `stillSignedInViaCookie` (notifications, which asks no rule), both in `kernel/middlewares/authorizations.ts`; the stream closes on the first failed check. The check follows the session's family, not the cookie that opened the stream, so a refresh rotation keeps the stream open and a logout closes it. The recheck timer lives once, in `infrastructure/http/sse.ts#openSseStream`. Same verdict as connecting — `kernel/middlewares/authorizations.ts#stillHoldsRuleViaCookie`, called from `modules/observability/services/stream.ts#streamObservabilityMetrics` and `modules/notifications/controllers/get-notifications-stream.ts` |

### From `understand/redis-cache-workers.md`

The one pub/sub that exists today carries something else: live notification frames
([Live messages between copies](#live-messages-between-copies)). There the state
really is process-local, a socket held by one worker, so only a message can reach it.

### From `understand/scaling.md`

#### What changes with more than one copy

- `/metrics` is per copy: a scrape through a balancer hits a different copy each time, so scrape every copy as its own target.
- The `ApiRestarting` alert is unreliable behind a balancer: `process_start_time_seconds` jumps between copies.
- SSE caps (per-user and global stream limits) are counted per copy, so the real ceiling is cap × copies.
- Rate-limit budgets are per process without a `limits` Redis, so a budget of 100 a minute becomes `100 × copies`. Nothing refuses to boot without it, because a copy cannot see its siblings: set `NODE_RATE_LIMIT_REDIS_URL` yourself.
- Without that Redis a solved ALTCHA challenge can be replayed across copies too: each copy remembers only its own spent challenges.
- A notification stream opened while Redis is down gets no cross-copy messages until a later stream on that copy (its own reconnect included) subscribes again.
- Queue backlog is a worker question: with a broker and no worker running, jobs wait in their queues until one starts.
- Copies are stateless: anything kept in memory is invisible to the others and dies on the next deploy or crash. State lives in Mongo or Redis.

### From `build/kubernetes-testing.md`

#### Kubernetes testing

`npm run k8s:rig -- up | drill | down` — a real one-node Kubernetes on your own machine, to watch the app
roll over three copies for real: probes, the grace period, the Service's endpoints, a live
stream's drain and, when the app has notifications, a frame crossing pods. This page is the setup, step by step, with the reason for each step.
The automated cousin, which needs none of this, is [Replicas testing](../build/replicas-testing.md).
GitHub runs the same rig weekly ([In CI](../build/kubernetes-testing.md#in-ci)).

#### Run it

| Command | What it does                                                                                                                             |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `drill` | A rolling restart under steady traffic, then the drain of a held stream and, when the app has notifications, a frame across pods (below) |

#### The drill

| Check                                                          | How                                                                                                                                                                                                   |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A frame caused on one new pod reaches a stream held on another | Stream via `port-forward pod/C`, `POST /notifications/read-all` via `port-forward pod/D`. Skipped (printed `SKIP`, not `PASS`) when `/notifications/stream` answers 404: the app has no notifications |

### From `build/replicas-testing.md`

#### The multi-copy suite

| Case                              | Asserts                                                                                                                                             |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| a live frame from a plain process | a stream held on copy A hears a notification a separate `node` process wrote, as a cron sweep does (`tests/replicas/support/write-notification.ts`) |

## Read next

- [`shop-tasks`](./shop-tasks.md) — the shop's buyer messages, staff notices and daily digest
- [`tasks`](./tasks.md) — `task.opened`, `task.overdue` and `task.assigned`
- [`webhooks`](./webhooks.md) — `webhook.subscription_auto_disabled`
- [Observability](./observability.md) — the SSE stream this one follows
- [Events & Logging](../understand/events-and-logging.md) — why events, and what the bus does not promise
