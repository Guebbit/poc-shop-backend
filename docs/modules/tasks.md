---
type: concept
audience: [developer]
---

# tasks

Situations someone must take and close: contact messages and system-opened tasks, routed to the staff who hold the matching permission set.

::: tip At a glance
**Owns** — situations someone must take and close: a contact message a visitor sent, or a task the system opened for staff. A signed-in sender's account is recorded, so erasure and export follow it.
**Depends on** — [`users`](./users.md) (the assignee's name) and [`access`](./access.md) (the roles of a person a task may be given to). [`notifications`](./notifications.md) depends on it (the two task events, and the main mailbox mail), and so do the listeners that open its system tasks, [`account-tasks`](./account-tasks.md) and [`shop-tasks`](./shop-tasks.md); the account erasure reaches it through the `personalData` manifest, never an import.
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
    account_tasks["account-tasks"]
    notifications["notifications"]
    shop_tasks["shop-tasks"]
    users["users"]
    zammad["zammad"]

    account_tasks --> tasks
    notifications --> tasks
    shop_tasks --> tasks
    zammad --> tasks
    tasks --> access
    tasks --> users
    tasks -. "task.assigned" .-> notifications
    tasks -. "task.due_soon" .-> notifications
    tasks -. "task.opened" .-> notifications
    tasks -. "task.overdue" .-> notifications
    tasks -. "task.closed" .-> shop_tasks

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class account_tasks,notifications,shop_tasks supporting;
    class access,users,zammad generic;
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
Credential: ✅ when an API key or a personal token can hold the rule, ✅ not `kind` when that kind cannot, — when none can (a tier without a credential module makes none). Generated from the rules and sets in
`src/modules/*/authorization.yaml` and the roles in `shared/rules/authorization-roles.generated.yaml`, asked of the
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
along. No token files the message as anonymous; a token that names no live session is refused `401`, so the client refreshes and sends it again as the person). An API key or a
personal token is no session: the message is filed as a guest's, with no `subjectId`, though a personal token acts as its owner elsewhere.

A visitor may add a **category** (`order`, `cancellation`, `return`, `payment`, `account`,
`privacy`, `other`) and the reference they typed (`reference`: an order number, a booking…; free text, never checked
against anything). Both are the filer's own words, so the export includes them.

## The list row {#the-list-row}

`GET /tasks` and `POST /tasks/search` answer a `TaskListItem`: kind, assignee, due date, status and
`actions`; a review's `review` (reason and figures), `links` and, once the system closed it,
`outcome`; a contact message's sender name and email, subject, `messagePreview` (the first 160
characters), category and reference. The whole message, the staff notes and the sender's account are `GET /tasks/{id}`, the
audited read. See [a list row is a list item](../reference/responses.md#a-list-row-is-a-list-item).

## System tasks {#system-tasks}

A producer module announces a situation through the outbox; a module that listens (`shop-tasks`,
[`account-tasks`](./account-tasks.md)) hands it to this engine (`services/system.ts`), which opens
**one task per situation**. The event that ends the situation closes it as `resolved` with
`resolution: cleared`, so "the system closed it" shows, and its notes are kept. `tasks` itself
subscribes to no producer and imports neither, and the producers never import `tasks`.

Every task the system opens has the kind `review` and stores no text: it carries a **reason**, that
reason's typed figures, up to three record links and, once closed by the system, sometimes a typed
`outcome`. The frontend words the screen from them; the mail and the person's own export name the
reason's label (`tasks.review-reason.<reason>`).

Full detail: [Task kinds, jurisdiction and lifecycle](./tasks-lifecycle.md#system-tasks).

## Jurisdiction {#jurisdiction}

Each task is routed to one **permission set**, frozen on the task when it opens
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
`{ taskId, kind, reason?, links?, routeSet, category?, work? }`, handing one to a colleague as
`task.assigned` (taking your own announces nothing, unless a key or a personal token did it), an
open one three days from its due date as `task.due_soon` and one that passes it as `task.overdue`
(both with the payload of `task.opened`, see [the reminders](#the-overdue-reminder)).
[`notifications`](./notifications.md#work-notices-for-staff) hears all four and does the telling,
so a situation is one task reason or one notice code, never both.

A staff close of an open task (resolve, mark as spam, delete) announces `task.closed`
`{ tenantId, taskId, kind, reason?, links?, closedAt, resolution? }` (no `resolution` on a delete),
so the module that owns the situation may react: [`shop-tasks`](./shop-tasks.md#the-shop-s-to-dos)
clears an account's review flag. The system's own closes announce nothing.

Full detail: [Task notices and the staff badge](./tasks-notices.md#who-is-told).

**With the [`zammad`](./zammad.md) module on**, a contact message becomes a Zammad ticket instead of a task, so none of this applies to it. A message that fell back after the last retry is a normal task, and the mail to the main mailbox is the link-only one: `[#ref]` and the admin link, no customer data, no `Reply-To` ([the hand-over](./zammad.md#the-hand-over)). The erasure notice is not sent either: it would land in the help desk as a ticket.

## The overdue reminder {#the-overdue-reminder}

An open task (`new` or `in_progress`) past its `dueAt` is announced once as `task.overdue`, by
the daily job `sweep:tasks-overdue` (06:40 UTC, ten minutes after the staff digest). The same
sweep announces once, three days ahead, an open task about to fall due as `task.due_soon`. The
sweep lives here, not in a module's openers, because every task has the same clock.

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

## The contact honeypot

`POST /tasks` carries a honeypot field (`website`) the contract declares and nothing persists: a non-empty value writes the row as `spam` and skips the notification, and the bot still gets its 202, so it learns nothing. The frontend builds the field itself, `aria-hidden` and `tabindex="-1"`, invisible to a sighted visitor (`tasks/services/contact.ts#create`).

## Its contact budgets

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

## The support mailbox

A contact message is stored twice: as a task in the database, and as a mail in the support mailbox
(`NODE_SUPPORT_EMAIL`). The task follows the rules above. The mailbox is the operator's own mail
provider, outside the app, so the app cannot delete from it.

**How long a mail is kept, and what an erasure does.**

| Question                           | Answer                                                                                                                                                                                                                                                                                    |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| How long is a mail kept?           | 24 months from arrival, the same window as a task. The operator deletes older mail every month (a mail rule can do it)                                                                                                                                                                    |
| What happens at an erasure?        | By any door (admin hard delete, the purge, the inactivity erasure, a restore replay), the shop deletes the person's messages, then mails the mailbox ONE notice with their `[#ref]`s only. Staff delete the matching mails: [the guide](../use-the-shop/support.md#mailbox-after-erasure) |
| What do the provider's backups do? | They age out on the provider's own schedule, which the Art. 28 processor contract states                                                                                                                                                                                                  |

**What Zammad keeps after a deletion task, and accepts.** The task row keeps a masked name and address
(`j*e@e*e.com`) and the ticket numbers; Zammad's audit log keeps a password change someone else made,
with the full name; a Ticket deletion task keeps the masked title. Zammad cleans all of it after
12 months. **What it cannot reach:** an article on another customer's ticket that mentions the person is
not found by any tool, so the staff guide says to write the order number, not the name, and the mention
ends with that ticket's own clock.

## Repeating an action (409)

- `POST /tasks/{id}/resolve` on a resolved task: `TASK_ALREADY_RESOLVED`; `mark-spam` on spam: `TASK_ALREADY_SPAM`; `reopen` on an open one: `TASK_ALREADY_OPEN`. A reopen that finds a newer open task on the same situation: `TASK_SUPERSEDED`, with the newer task's id in `details`.
- `POST /tasks/{id}/unassign` on a task nobody holds: `TASK_NOT_ASSIGNED`; `POST …/assign` to the person who holds it already: `TASK_ALREADY_ASSIGNED`. Both write, announce and audit nothing.
- The other shop refusals of the same kind: `USER_ALREADY_ACTIVE` / `USER_ALREADY_INACTIVE` and `USER_ROLE_NOT_ASSIGNED` / `USER_ROLE_ALREADY_ASSIGNED` ([users](users.md#repeating-an-action-answers-409)), `ORDER_PURCHASE_HOLD_NOT_SET` ([purchase holds](orders-withdrawal-and-hold.md)).

## Who enqueues mail

The `enqueueEmail` callers are `account/services/mail.ts` (reset, verification, restore links), `orders/services/notify.ts` and `cancel-mail.ts`, `payments/services/notify.ts`, `delivery/services/notify.ts`, `returns/services/notify.ts`, `tasks/services/contact.ts` and `tasks/services/personal-data.ts`. `grep -rn enqueueEmail src` is the live list.

## Its replay is bodiless

`POST /tasks` is the keyed route that answers with a bodiless `202`, so a replay of it is bodiless too ([the ledger](../understand/idempotency.md#a-body-less-answer-is-captured-too)).

## Its mutation run

`tasks/model.ts` (124 related test files) ran out of memory by file 23 at a 4 GB heap with neither memory fix, and finished in 0.6–3.2 GB with the collection fix ([why](../build/mutation-testing-memory.md#collect-after-each-file)).

## Export by an unproven address {#export-by-an-unproven-address}

| Attack                        | How it works                                                         | This boilerplate                                                                            |
| ----------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Export by an unproven address | sign up with a victim's address, export, read the messages they sent | Email-matched sections join an export only once the address is verified — `tasks/module.ts` |

## Read next

- [Task kinds, jurisdiction and lifecycle](./tasks-lifecycle.md) — a deeper page of this module
- [Task notices and the staff badge](./tasks-notices.md) — a deeper page of this module
- [Users](./users.md) — the assignee, and the erase cascade this module joins
- [Access](./access.md) — the roles a task may be given to
- [Modules overview](./start.md) — the whole context map
- [Email & PDF Rendering](../understand/email-and-rendering.md) — the triage notification
- [Security](../understand/security.md) — the rate-limit budgets, including this module's own
- [Audit logs](../understand/events-and-logging.md#every-action) — what a triage action records
- [Ops & Assets](../reference/ops.md) — the retention window and why changing it needs `db:sync`
