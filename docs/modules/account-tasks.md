---
type: concept
audience: [developer]
---

# account-tasks

Opens a to-do for the staff who erase accounts when a person's data export fails, and closes it when a later export is ready.

::: tip At a glance
**Owns** — one review reason's opening and closing: `export_failed`. No collection, no route, no job.
**Depends on** — `account` (the two events it hears), `tasks` (the doors it writes through) and `users` (the staff page of the person the to-do is about).
**Breaks if you change** — the `export_failed` link: it is `{ type: 'user', id }`, the record `account.export_ready` closes it by.
:::

## Its neighbourhood

<!-- module-graph:account-tasks:start -->

_Solid arrows are imports. Dotted arrows are domain events — the return path an import
graph cannot see._

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 30, 'rankSpacing': 60}}}%%
flowchart LR
    account_tasks["account-tasks<br/><i>this module</i>"]
    account["account"]
    tasks["tasks"]

    account_tasks --> account
    account_tasks --> tasks
    account -. "account.export_failed" .-> account_tasks
    account -. "account.export_ready" .-> account_tasks

    classDef core fill:#dbeafe,stroke:#2563eb,color:#111827;
    classDef supporting fill:#fef3c7,stroke:#d97706,color:#111827;
    classDef generic fill:#dcfce7,stroke:#16a34a,color:#111827;
    classDef centre fill:#ede9fe,stroke:#7c3aed,stroke-width:2px,color:#111827;
    class account,tasks generic;
    class account_tasks centre;
```

<!-- module-graph:account-tasks:end -->

## The story

`tasks` is the engine and knows no producer: it does not import `account`. This link module is the
one place that does. Delete it and a failed export simply has no listener; `tasks` and `account`
are untouched.

```mermaid
flowchart LR
    A["account"] -. "account.export_failed<br/>account.export_ready" .-> AT["account-tasks"]
    AT -->|"openSystemTask / clearSystemTasks"| T["tasks"]
    AT -->|"staffPages.user"| U["users"]
```

## The to-do it opens {#the-to-do-it-opens}

| Event                   | Does                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| `account.export_failed` | opens one review `export_failed`, routed to `UserErasure`, due in 72 hours, linked to the person |
| `account.export_ready`  | closes that person's open review `export_failed` as `cleared`; nothing open, nothing happens     |

The to-do links to the person (`{ type: 'user', id }`), not to the export, so there is one open
to-do per person however many exports failed: a second failure touches the open one. Its `work`
link is the person's staff page, the `user` row of `users`' `frontend-links.yaml`. To-dos opened
before the link moved keep their `export` link; staff close them by hand.

The dedup, the replay rules and the overdue sweep are the engine's: see
[System tasks](./tasks.md#system-tasks).

## Who is told {#who-is-told}

Opening is `tasks`' announcement, `task.opened`; `notifications` tells every staff member who holds
`UserErasure`. This module sends no mail and no notice of its own.

## Read next

- [Tasks](./tasks.md) — the engine this module feeds
- [Task lifecycle](./tasks-lifecycle.md#system-tasks) — the kinds, their opening and ending events
- [Account](./account.md) — the module whose events it hears
