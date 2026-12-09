---
type: concept
audience: [developer]
---

# tasks

Situations someone must take and close: contact messages and system-opened tasks, routed to the staff who hold the matching permission set.

::: tip At a glance
**Owns** — situations someone must take and close: a contact message a visitor sent, or a task the system opened for staff. A signed-in sender's account is recorded, so erasure and export follow it.
**Depends on** — [`users`](./users.md) (the assignee's name) and [`access`](./access.md) (the roles of a person a task may be given to). [`notifications`](./notifications.md) depends on it (the two task events, and the main mailbox mail); the account erasure reaches it through the `personalData` manifest, never an import.
**Breaks if you change** — the `status` doors and their stamps (`closedAt`, `resolution`, the dedup key): the retention clock and the one-open-task-per-situation rule both live there.
:::

## Its neighbourhood

<!-- module-graph:tasks:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    tasks["tasks<br/><i>this module</i>"]
    access["access"]
    account["account"]
    notifications["notifications"]
    shop_tasks["shop-tasks"]
    users["users"]
    zammad["zammad"]

    notifications --> tasks
    shop_tasks --> tasks
    zammad --> tasks
    tasks --> access
    tasks --> account
    tasks --> users
    account -. "account.export_failed" .-> tasks
    account -. "account.export_ready" .-> tasks
    tasks -. "task.assigned" .-> notifications
    tasks -. "task.due_soon" .-> notifications
    tasks -. "task.opened" .-> notifications
    tasks -. "task.overdue" .-> notifications

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class notifications,shop_tasks supporting;
    class access,account,users,zammad generic;
    class tasks centre;
```

<!-- module-graph:tasks:end -->

## Who can do what

Every rule this module declares and who holds it, role by role. The rule is what a route guard asks for; the set is what a role lists.

<!-- permissions:start -->

| Rule          | Set              | `guest` | `unverified` | `customer` | `manager` | `warehouse` | `support` | `editor` | `moderator` | `admin` | `operator` | Credential | What it lets them do                                                                                                     |
| ------------- | ---------------- | ------- | ------------ | ---------- | --------- | ----------- | --------- | -------- | ----------- | ------- | ---------- | ---------- | ------------------------------------------------------------------------------------------------------------------------ |
| `read:Task`   | `TaskDisplay`    | —       | —            | —          | ✅        | —           | ✅        | —        | —           | ✅      | —          | ✅         | Read tasks — contact messages, and the system tasks of a permission set the caller holds.                                |
| `update:Task` | `TaskManagement` | —       | —            | —          | —         | —           | ✅        | —        | —           | ✅      | —          | ✅         | Work a task — resolve, mark as spam, reopen, assign, add a note. A system task also needs the task's own permission set. |
| `delete:Task` | `TaskManagement` | —       | —            | —          | —         | —           | ✅        | —        | —           | ✅      | —          | ✅         | Remove a task. A system task also needs the task's own permission set.                                                   |

✅ held · `own` only the caller’s own rows · ⚡c / ⚡s needs a freshly proved session (critical / sensitive) ·
Credential: ✅ when an API key can be minted with the rule (a tier without an api-keys module mints none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.yaml`, asked of the
evaluator — [Authorization](../understand/authorization.md) explains the model.

<!-- permissions:end -->

## The story

A task is **one situation someone must take and close**. Two sources open one:

| Source    | Opened by                                         | Is about                                  | Worked by                                      |
| --------- | ------------------------------------------------- | ----------------------------------------- | ---------------------------------------------- |
| `visitor` | the contact form, `POST /tasks`                   | what the person wrote                     | whoever holds `TaskDisplay` / `TaskManagement` |
| `system`  | a domain event, see [System tasks](#system-tasks) | a record: an order, a refund, an account… | whoever holds the task's **route set**         |

The form is open to anyone, a stranger's write alongside signup, login, password reset,
second-factor login and analytics events. It always records the address typed; when the sender is
signed in it also records the account (`subjectId`, read from the session token the browser sends
along. No token files the message as anonymous; a token that names no live session is refused `401`, so the client refreshes and sends it again as the person).

A visitor may add a **category** (`order`, `cancellation`, `return`, `payment`, `account`,
`privacy`, `other`) and the reference they typed (`reference`: an order number, a booking…; free text, never checked
against anything). Both are the filer's own words, so the export includes them.

## The list row {#the-list-row}

`GET /tasks` and `POST /tasks/search` answer a `TaskListItem`: the sender's name and email, subject,
a `messagePreview` of the first 160 characters, category, reference, assignee, due date, status
and `actions`. The whole message, the staff notes and the sender's account are `GET /tasks/{id}`, the
audited read. See [a list row is a list item](../reference/responses.md#a-list-row-is-a-list-item).

## System tasks {#system-tasks}

A producer module announces a situation through the outbox; `tasks` subscribes (`module.ts`,
`services/system.ts`) and opens **one task per situation**. The event that ends the situation
closes it as `resolved` with `resolution: cleared`, so "the system closed it" shows, and its notes
are kept. The producers never import `tasks`.

Full detail: [Task kinds, jurisdiction and lifecycle](./tasks-lifecycle.md#system-tasks).

## Jurisdiction {#jurisdiction}

Each kind of task is routed to one **permission set**, frozen on the task when it opens
(`domain/routing.ts`). A role is a bundle of sets, so routing to a set routes to every role that
holds it, and the administrator holds every set, with no special case.

Full detail: [Task kinds, jurisdiction and lifecycle](./tasks-lifecycle.md#jurisdiction).

## Lifecycle {#lifecycle}

`status` is **read-only**. It moves through three bodyless doors, and through assignment.

Full detail: [Task kinds, jurisdiction and lifecycle](./tasks-lifecycle.md#lifecycle).

## Notes {#notes}

`POST /tasks/{id}/notes` appends to the staff thread: append-only, with author and time, allowed
on a closed task too. Write each note as if the customer will read it: the data subject's export
carries the words and the time, never the author.

Full detail: [Task kinds, jurisdiction and lifecycle](./tasks-lifecycle.md#notes).

## Who is told {#who-is-told}

A task never mails anyone itself. A new one (spam excluded) is announced as `task.opened`
`{ taskId, kind, routeSet, category?, work? }`, handing one to a colleague as `task.assigned`
(taking your own announces nothing), an open one three days from its due date as `task.due_soon`
and one that passes it as `task.overdue` (both with the payload of `task.opened`, see
[the reminders](#the-overdue-reminder)).
[`notifications`](./notifications.md#work-notices-for-staff) hears all four and does the telling,
so a situation is one task kind or one notice code, never both.

Full detail: [Task notices and the staff badge](./tasks-notices.md#who-is-told).

**With the [`zammad`](./zammad.md) module on**, a contact message becomes a Zammad ticket instead of a task, so none of this applies to it. A message that fell back after the last retry is a normal task, and the mail to the main mailbox is the link-only one: `[#ref]` and the admin link, no customer data, no `Reply-To` ([the hand-over](./zammad.md#the-hand-over)). The erasure notice is not sent either: it would land in the help desk as a ticket.

## The overdue reminder {#the-overdue-reminder}

An open task (`new` or `in_progress`) past its `dueAt` is announced once as `task.overdue`, by
the daily job `sweep:tasks-overdue` (06:40 UTC, ten minutes after the staff digest). The same
sweep announces once, three days ahead, an open task about to fall due as `task.due_soon`. The
sweep lives here, not in a module's openers, because every kind has the same clock.

Full detail: [Task notices and the staff badge](./tasks-notices.md#the-overdue-reminder).

## The staff badge {#the-staff-badge}

This is the Tasks badge only; the other staff badges are counted by [`GET /shop-tasks/summary`](./shop-tasks.md#the-nav-badge-summary).

Full detail: [Task notices and the staff badge](./tasks-notices.md#the-staff-badge).

## Personal data

| Topic       | Rule                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Export      | Two sections, both always present. `tasks`: the visitor tasks the person owns (sent signed in, or under their **verified** address). `systemTasks`: the system tasks about them, by `subjectId`, every field except the staff ids and the dedup key                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Notes       | Exported as words and time, never the author. A task is itself an assessment of the person, so it is theirs to read (CJEU C-434/16)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Erasure     | In the hard-delete transaction only (the purge, an admin hard delete, the inactivity erasure), **never at the reversible lock**. Visitor tasks: deleted, and once the erasure commits the main mailbox gets ONE notice with their `[#ref]`s (none when there were no messages). System tasks whose record IS the person (a `user` or `export` link): deleted. Others (order, payment…): kept, detached from the account. An erased member of staff is removed as assignee and as note author                                                                                                                                                                                                                                                                         |
| Retention   | A TTL on `closedAt` (`NODE_TASKS_RETENTION_DAYS`, default 730 — 24 months). An open system to-do never expires; a reopen stops the clock. A visitor's message has a second TTL on `createdAt` (same window, partial on `source: visitor`), so a forgotten one is deleted 730 days after it arrived, closed or not. **Spam is kept 30 days**, not 730: a third TTL, `tasks_spam_ttl`, on `closedAt` and partial on `resolution: spam`, so a bot catch (closed at birth) and a message staff marked spam both go after 30 days, in basic mode and with the help desk on Changing a window, or the first deploy of the spam index, on a live database needs `npm run db:sync` — a restart alone fails the boot, the same caveat [`audit-logs`](./audit-logs.md) carries |
| Not matched | An old address after an email change, or a message typed under another address while signed out, is not matched: the technician finds those by hand                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

The owned set is one pure rule, `ownTasksFilter` in `domain/ownership.ts`, used by both the export
and the erasure, so they cannot disagree. The `{ subjectId }` and `{ email }` indexes serve it.

## Moved here from the shared pages

What the shop said in the shared pages that is about this module. Each part names its source page, which now carries the text every tier shares.

### From `understand/security.md`

**A third budget, the same shape as neither.** The contact budgets (`contactLimiters`: `submissionLimiter` per address, plus a per-email and a per-address-block budget) guard `tasks`'s
`POST /tasks` — a public write that causes an outbound email (signup and reset also do, under their own budgets; this one reaches the operator) — and it inverts the rule
above: `skipSuccessfulRequests` is deliberately **off**. A credential attempt is abusive when it
FAILS (a wrong guess); a contact-form submission is abusive when it SUCCEEDS (a bot posts a
well-formed body, gets a `202`, and an operator gets an email). Mounting `credentialLimiters` on
`POST /tasks` would therefore change nothing at all — it would count zero of the requests that matter.
`submissionLimiter` spends its budget on every request, success or failure, keyed on the caller's
address like the global limiter, at a much smaller default (`NODE_SUBMISSION_RATE_LIMIT_MAX=5`) —
a person files a contact request once. The other two are `NODE_SUBMISSION_RATE_LIMIT_EMAIL_MAX` (5) and
`NODE_SUBMISSION_RATE_LIMIT_BLOCK_MAX` (20).

### From `understand/data-retention.md`

#### The support mailbox

A contact message is stored twice: as a task in the database, and as a mail in the support mailbox
(`NODE_SUPPORT_EMAIL`). The task follows the rules above. The mailbox is the operator's own mail
provider, outside the app, so the app cannot delete from it.

**What Zammad keeps after a deletion task, and accepts.** The task row keeps a masked name and address
(`j*e@e*e.com`) and the ticket numbers; Zammad's audit log keeps a password change someone else made,
with the full name; a Ticket deletion task keeps the masked title. Zammad cleans all of it after
12 months. **What it cannot reach:** an article on another customer's ticket that mentions the person is
not found by any tool, so the staff guide says to write the order number, not the name, and the mention
ends with that ticket's own clock.

### From `understand/idempotency.md`

#### A body-less answer is captured too

The ledger records a response through `json`, and a bodiless one (`202` from `acceptedResponse`,
`204` from `noContentResponse`) through `end`. A replay of a bodiless outcome is bodiless too: the
stored status, no content type, no bytes. `POST /tasks` is the keyed route that answers this way.

### From `understand/write-methods-post.md`

#### Repeating an action (409)

- `POST /users/{id}/activate` on an active account: `USER_ALREADY_ACTIVE`; `deactivate` on a
  deactivated one: `USER_ALREADY_INACTIVE`.
- `POST /tasks/{id}/resolve` on a resolved task: `TASK_ALREADY_RESOLVED`; `mark-spam` on spam:
  `TASK_ALREADY_SPAM`; `reopen` on an open one: `TASK_ALREADY_OPEN`. A reopen that finds a newer
  open task on the same situation: `TASK_SUPERSEDED`, with the newer task's id in `details`.
- `POST /purchase-holds/{userId}/lift` on an account with no hold and no review flag:
  `ORDER_PURCHASE_HOLD_NOT_SET`.
- `POST /users/{id}/revoke-role` on an account with no staff role: `USER_ROLE_NOT_ASSIGNED`;
  `POST …/assign-role` naming the role it holds already: `USER_ROLE_ALREADY_ASSIGNED`. Both write and
  audit nothing.
- `POST /tasks/{id}/unassign` on a task nobody holds: `TASK_NOT_ASSIGNED`; `POST …/assign` to the
  person who holds it already: `TASK_ALREADY_ASSIGNED`. Both write, announce and audit nothing.
- A retried `DELETE` is never this refusal: what it answers with nothing left to remove is
  [DELETE — remove](../understand/write-methods.md#delete-—-remove). The line rule's repeat 200 is for adds only: removing a line
  not held is a 404.
- The caller's `actions` flag for the move is `false` in that state, so a screen never offers it.
- Every 409 names a code, and the code is listed in a contract fragment's `x-error-codes`: a bare
  message cannot be told from its neighbour by a client. `tests/cross-cutting/api-standards.test.ts`
  reads the source for it.

### From `understand/defences/client-side.md`

#### Rows that need both halves

| Attack                            | How it works                                                                 | This backend's half                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cross-site request forgery (CSRF) | cookies auto-attached to a cross-site form or fetch; no token, no `SameSite` | **In `jwt` mode no ambient cookie authenticates a mutation.** Every write requires an `Authorization: Bearer` header, which the browser never attaches on its own — only code the frontend runs can. (In `cookie` mode the session cookie does authenticate writes, so every one of them checks the `Origin` instead — see [the two modes](../understand/defences/authentication.md).) The refresh cookie the browser DOES send automatically only reaches `POST /account/refresh`, which MINTS a token rather than acting on one, and which (like logout and the SSE streams) refuses a request naming a foreign `Origin`. The frontend's half is attaching the header — `boilerplate-vue-frontend/src/infrastructure/http/interceptors.ts#onRequest`. |
| Login CSRF                        | a forged login form lands the victim in the attacker's session               | The OAuth callback is the case that matters: a double-submit `state` cookie, minted and set in the same response that hands it to the provider, and the callback rejects a mismatch with 400 — `account/oauth/state.ts`, `account/controllers/get-oauth-callback.ts`. The frontend's only role is the top-level navigation that starts the dance.                                                                                                                                                                                                                                                                                                                                                                                                       |
| Cookie flag omissions             | missing `HttpOnly`, `Secure`, `SameSite`                                     | The refresh cookie (`__Host-session`) is `httpOnly`, `sameSite: 'lax'`, `Secure` everywhere, `Path=/`, no `Domain` (the `__Host-` prefix). The `isAuth` UI hint set alongside it is deliberately none of those — it carries no credential — `account/session/cookies.ts`. See [Taking the session](../understand/defences/authentication.md#taking-the-session).                                                                                                                                                                                                                                                                                                                                                                                        |
| Spam via forms (honeypot)         | a bot fills every field, including the one no human can see                  | The contract declares a `website` field nothing persists; a non-empty value writes the row as `spam` — the frontend renders it `aria-hidden` and `tabindex="-1"` — `tasks/services/contact.ts#create`. See [Automation and abuse](../understand/defences/automation-and-abuse.md#accounts-and-content-at-scale).                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Web cache deception               | `/account/me.css` tricks a cache into storing a private page                 | The response cache is keyed by route, parameters and locale, and only for answers that are the same for every caller; a caller whose answer would differ bypasses it (`scopeKey`) — see [HTTP and caches](../understand/defences/http-and-caches.md#caches).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

### From `understand/defences/disclosure.md`

#### The server talking about itself

| Attack                       | How it works                                         | This boilerplate                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Debug / diagnostic endpoints | profilers, debug consoles, `/actuator`, `/__debug__` | Routes are mounted from each module's own manifest, so there is no undeclared route to find — `app/routes.ts`, `kernel/registry.ts`. The one test-only surface (`/__test/*`) is not in `src/` at all: it lives in `scenarios/support/demo.ts`, which the production image does not copy, and `createApp` mounts it only when `scenarios/run-server.ts` passes it in. |
| HTML comments and dead code  | TODOs with hostnames, commented-out admin links      | No HTML is generated except email and invoice templates, which render fixed markup — `src/modules/*/templates/`                                                                                                                                                                                                                                                      |

### From `understand/rabbitmq.md`

Callers include `account/services/mail.ts` (reset, verification, restore links),
`orders/services/notify.ts` and `cancel-mail.ts`, `payments/services/notify.ts`,
`delivery/services/notify.ts`, `returns/services/notify.ts`, `tasks/services/contact.ts` and `tasks/services/personal-data.ts`. `grep -rn enqueueEmail src` is the live list.

### From `build/documentation-style.md`

#### Task

```md
---
type: task
audience: [developer]
---

#### <Verb the thing>

<One line: what you will have at the end.>

#### Before you start

- <what must already be true>

#### Steps

1. <one action, with the command to run>
2. <the check that shows it worked>

#### Read next

- [<the page for the next job>](../build/x.md)
```

### From `build/module-lifecycle.md`

```ts
// src/modules/tasks/module.ts (abridged)
import path from 'node:path';
import type { AppModule } from '@kernel/registry';
import { router } from './routes';

/**
 * Contact requests: anyone may file one, admins read and triage them. Records an email address
 * rather than referencing a user, since the form is open to people with no account. A leaf in
 * both directions.
 */
export default {
    name: 'tasks',
    mounts: [{ basePath: '/tasks', routes: router }],
    // REQUIRED, not optional — a module cannot compile without answering this. 'none' is the
    // explicit, reviewed answer for a module with nothing personal to export.
    personalData: [{ section: 'tasks', collect: (subject) => findOwnTasksForExport(subject) }],
    locales: path.join(__dirname, 'locales')
} satisfies AppModule;
```

#### 2 · The registration

```ts
// src/modules.generated.ts — generated, gitignored
import tasks from './modules/tasks/module';

export const enabledModules: AppModule[] = [account, auditLogs, cart /* … */, tasks];

export type ModuleName = 'account' | 'audit-logs' | 'cart' /* … */ | 'tasks';
```

#### 5 · The page

The code comes from `notes`. For the page, copy that of a module shaped like yours — [`notes`'s](notes.md)
or [`tasks`'s](tasks.md) is a good model — and replace it. Do not
restate what the code already says — the routes are in `src/modules/<name>/routes.ts` and
`openapi.yaml`, the fields are in `model.ts`, and a page repeating either goes stale the first time
someone edits the source and not the prose. A module page owns the DECISION; the mechanism belongs
to a page under [Tools](../understand/tool-map.md) or [Theory](../understand/start.md).

### From `build/mutation-testing-memory.md`

#### Stryker's coverage records, and collecting after each file {#collect-after-each-file}

| Mutated file (related test files) | Heap cap | Neither fix              | Collection only      | Both |
| --------------------------------- | -------- | ------------------------ | -------------------- | ---- |
| `tasks/model.ts` (124)            | 4 GB     | out of memory by file 23 | finished, 0.6–3.2 GB | —    |

## Read next

- [Task kinds, jurisdiction and lifecycle](./tasks-lifecycle.md) — a deeper page of this module
- [Task notices and the staff badge](./tasks-notices.md) — a deeper page of this module
- [Users](./users.md) — the assignee, and the erase cascade this module joins
- [Access](./access.md) — the roles a task may be given to
- [Modules overview](./start.md) — the whole context map
- [Email & PDF Rendering](../understand/email-and-rendering.md) — the triage notification
- [Security](../understand/security.md) — the rate-limit budgets, including this module's own
- [Audit logs](./audit-logs.md#every-action) — what a triage action records
- [Ops & Assets](../reference/ops.md) — the retention window and why changing it needs `db:sync`
