---
type: concept
audience: [developer]
---

# Task kinds, jurisdiction and lifecycle

What kinds of task exist, which staff may take them, and how a task moves from open to closed.

## System tasks {#system-tasks}

A producer module announces a situation through the outbox; a listener module (`shop-tasks`, or
[`account-tasks`](./account-tasks.md) for the data export) hands it to `tasks` (`services/system.ts`),
which opens **one task per situation**. The event that ends the situation
closes it as `resolved` with `resolution: cleared`, so "the system closed it" shows, and its notes
are kept. The producers never import `tasks`.

There are two kinds: `contact`, a visitor's message, and `review`, everything the system opens. A
review says why it was opened with its **reason**. `tasks` declares one reason of its own; the
others are [`shop-tasks`](./shop-tasks.md#the-shop-s-to-dos)'.

| Reason          | Opens on                | Cleared by                                          | Due (`dueAt`) |
| --------------- | ----------------------- | --------------------------------------------------- | ------------- |
| `export_failed` | `account.export_failed` | a later `account.export_ready` for the same account | +72 h         |

`export_failed` links to the person (`{ type: 'user', id }`), so a second failure of the same person touches the open to-do instead of opening another. A to-do opened before that change keeps its `export` link and is closed by hand.

**One situation is a task or a notice, never both.** `shop-tasks`' review `account_review` is opened only by
the review flag that pauses nothing; the automatic hold already tells the staff who can place a
hold (`shop-tasks.staff.purchase-hold-placed`). A `task.opened` is what `notifications` turns into
a work notice.

**Dedup and replays.** The dedup key is `review:<reason>:<links sorted by type, then id>`, unique
while open. A repeat
of an open situation only stamps `lastSeenAt` / `seenCount` and keeps the earlier `dueAt`; two racing
events open one task (the loser of the unique key touches). Each task remembers its last 20
event ids, and an id already seen is a no-op, so a redelivery after the task closed cannot open
it again. The same situation returning after a close opens a **new** task. A clearing event on a
task staff closed first does nothing.

**Closing by the system.** `clearSystemTasks(reasons, link, outcome?)` closes the open reviews
whose reason is in the list and whose links hold that link, so one link closes a review that names
several records. The closing module may name a typed `outcome` (for example `proof_sent`); `notes`
stay the staff's own.

**Replacing an open task.** A producer whose new event may make the open review of the same
situation out of date passes `replaceOpen: true` to `openSystemTask`. After the replay check: an
open review with the same figures is only touched; one with other figures is closed as `cleared`
with outcome `replaced` (and the close is audited) in the one transaction that inserts the new one,
which takes its key and has no assignee. A redelivered event is a no-op, so it never closes the
task it opened.

**The shop's reasons.** The reviews a payment, stock or delivery situation opens (for example a
refund owed by hand, a refused refund, a mismatch, a dispute, a payment with no hold, the delay
reminder) belong to [`shop-tasks`](./shop-tasks.md#the-shop-s-to-dos), which opens them through this
engine. The dedup and replay rules above apply to them unchanged.

## Jurisdiction {#jurisdiction}

Each task is routed to one **permission set**, frozen on the task when it opens
(`domain/routing.ts`). A role is a bundle of sets, so routing to a set routes to every role that
holds it, and the administrator holds every set, with no special case.

| Task                      | Route set     |
| ------------------------- | ------------- |
| `contact`                 | `TaskDisplay` |
| `review`, `export_failed` | `UserErasure` |

A review's set is named by its opener; the shop's reasons route to the sets listed in
[shop-tasks](./shop-tasks.md#the-shop-s-to-dos).

A `contact` task exists only when no help desk took the message: with [`zammad`](./zammad.md) on, the message is a Zammad ticket and the same people answer it there ([with a help desk on](#help-desk)).

A visitor task is the inbox's: anyone who may read tasks reads it. A system task is visible
and workable only to a caller who holds its route set; to anyone else it is a **404**, not a 403 (it
does not admit to existing). Every route also asks the plain `Task` rule, so today the people who
reach this page are the holders of `TaskDisplay` / `TaskManagement`; a role that holds only a
routed set (a warehouse worker and a shop to-do) needs the route guard widened first.
Assignment is stricter on purpose: an assignee needs the route set and `update:Task`, so with the
preset roles only `admin` can be handed a system task, and `support` can also be handed a contact
message (a contact message is a visitor task).

## With a help desk on {#help-desk}

While the [`zammad`](./zammad.md) module is on (`NODE_ZAMMAD_URL` set), a contact message that is not
spam does **not** become a task. `POST /tasks` still answers `202`; the message is handed to
Zammad as a ticket and staff answer it there. The task exists only when the hand-over failed
after its last retry: then it is an ordinary contact task, and the mail to the support mailbox is the
link-only one. Spam is filed here as always, in both modes.

```mermaid
flowchart LR
    V["visitor form"] --> S{"spam?"}
    S -->|yes| SP["spam task<br/><i>closed at birth</i>"]
    S -->|no| M{"help desk on?"}
    M -->|no| N["new task"]
    M -->|yes| Z["Zammad ticket"]
    Z -->|"last retry failed"| N
```

The port that decides this lives in `contact-delivery.ts`: a module installs it from its
`onRegistered`, and `tasks` names no module.

## Lifecycle {#lifecycle}

`status` is **read-only**. It moves through three bodyless doors, and through assignment.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 50}}}%%
flowchart LR
    V["visitor form"] --> H{"honeypot?"}
    H -->|yes| SP["spam<br/><i>closed at birth</i>"]
    H -->|no| N["new"]
    N -->|"assign / take"| P["in_progress"]
    P -->|"give back"| N
    N -->|"POST resolve"| R["resolved<br/><i>resolution: staff</i>"]
    P -->|"POST resolve"| R
    N -.->|"POST mark-spam"| SP
    P -.->|"POST mark-spam"| SP
    R -->|"POST mark-spam"| SP
    SP -->|"POST resolve"| R
    R -->|"POST reopen"| N
    SP -->|"POST reopen"| N
    R & SP -.->|"closedAt + retention"| X(("gone"))

    classDef open fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef done fill:#ccfbf1,stroke:#0f766e,color:#111827;
    classDef bad fill:#fee2e2,stroke:#b91c1c,color:#111827;
    class N,P,H open;
    class R done;
    class SP,X bad;
```

| Door               | From                       | To                                     | Stamps                                                                                                                                                  |
| ------------------ | -------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST …/resolve`   | new, in progress, spam     | resolved                               | `resolution: staff`, `closedAt` (kept if already closed), `respondedAt` once; releases the dedup key                                                    |
| `POST …/mark-spam` | new, in progress, resolved | spam                                   | `resolution: spam`, `closedAt` (kept); releases the dedup key                                                                                           |
| `POST …/reopen`    | resolved, spam             | in progress with an assignee, else new | clears `closedAt`, `resolution` and `outcome`; restores the dedup key; **keeps `dueAt`**                                                                |
| `POST …/assign`    | new, in progress           | in progress                            | the assignee must hold the task's route set and `update:Task` (else 422); the person who holds it already: 409 `TASK_ALREADY_ASSIGNED`, nothing written |
| `POST …/unassign`  | any                        | an in-progress task goes back to new   | clears the assignee; nobody held it: 409 `TASK_NOT_ASSIGNED`, nothing written or audited                                                                |

Every move is **one conditional write** filtered on the status that was read, so two clicks give one
200 and one 409. A repeat answers 409 with `TASK_ALREADY_RESOLVED`, `TASK_ALREADY_SPAM` or
`TASK_ALREADY_OPEN`; a reopen that finds a newer open task holding the same dedup key answers
`TASK_SUPERSEDED` with that task's id in `details`. Spam to resolve keeps the time the task
was first closed. A move that loses the race three times in a row (the task keeps changing under
it) answers the app-wide 409 `CONFLICT`, never a code about the task's state: reload and retry.
The deadline (`dueAt`) belongs to the situation, not to the reopen, so it is kept.
Every answer is the task, with the caller's `actions` telling a screen which buttons to show.

## Notes {#notes}

`POST /tasks/{id}/notes` appends to the staff thread: append-only, with author and time, allowed
on a closed task too. Write each note as if the customer will read it: the data subject's export
carries the words and the time, never the author.

## Read next

- [tasks](./tasks.md) — the module's own page
