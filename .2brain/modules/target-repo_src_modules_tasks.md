---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: src/modules/tasks/
files: 69
updated: 2026-12-14T16:59:20.547988+00:00
---

# src/modules/tasks/

## Purpose

The `tasks` module handles "situations someone must take and close". These are either messages visitors send through the public contact form, or work the system opens for staff when something happens elsewhere. Staff who hold the matching permission set see these tasks in a queue and work them: assign, note, resolve, mark as spam, or reopen. The module also sends overdue and due-soon reminders. It owns the task collection, the lifecycle rules, the jurisdiction rules, and the personal-data export and erasure for tasks.

## Key parts

- **Manifest and contracts**
  - `module.ts` and `module.yaml` declare what the module mounts, configures, schedules, exports or erases as personal data, and subscribes to.
  - `openapi.yaml` is the HTTP contract.
  - `asyncapi.domain-events.yaml` declares the domain events, which travel over the `outbox` and carry only closed codes and ids, never visitor text.
  - `frontend-links.yaml` lists the frontend routes tied to the module.
- **Authorization**
  - `authorization.yaml` defines permission rules and sets on `Task` subjects.
  - `authorization-roles.yaml` assigns those permissions to roles.
  - `access.ts` narrows which rows a caller can see, so route guards and queries agree.
- **HTTP layer**
  - `routes.ts` has one public route, `POST /tasks` (the contact form). Everything else sits behind a single auth gate, and each route states the one permission it needs.
  - `controllers/` has one controller per endpoint: search and read, summary, assign and unassign, notes, delete, and the resolve, mark-spam and reopen doors.
  - `presenter.ts` turns a stored task into the wire shape, adding `overdue`, `actions`, and the assignee's name.
  - `rate-limits.ts` holds the contact-form budgets.
- **Domain (`domain/`)** holds pure rules with no Express or Mongoose.
  - `lifecycle.ts` covers the status doors.
  - `actions.ts` works out which actions a caller may perform on a task.
  - `routing.ts` decides which permission set has jurisdiction over a task.
  - `system.ts` describes what each system situation opens as a task.
  - `ownership.ts` defines which tasks belong to a person, and is used by both export and erasure.
- **Services (`services/`)** are assembled into one `taskService` in `services/index.ts`.
  - `contact.ts` creates contact tasks and screens for spam.
  - `read.ts` does the jurisdiction-bounded reads.
  - `overdue.ts` runs the reminder sweeps.
  - `personal-data.ts` does the export and erasure.
  - There are more use-case files beyond those listed here.
- **Persistence**
  - `model.ts` is the Mongoose schema, including the TTL retention indexes and the serialization rules.
  - `repository.ts` adds conditional single-`findOneAndUpdate` status moves, sweep claims, system-task writes, and bulk erasure operations.
- **Cross-cutting**
  - `config.ts` sets closed-task retention and the contact response SLA.
  - `audit.ts` registers audit actions, including reads, because task rows contain a stranger's email and free text.
  - `events.ts` names the emitted events.
  - `emails.ts` builds the operator mails.
  - `jobs.ts` declares the reminder sweep job.
  - `contact-delivery.ts` is the optional help-desk hook.
- **`index.ts`** is the only surface sibling modules may import.

## How it connects

- **`notifications`**: it consumes the `task.*` events (opened, overdue, due soon) to produce staff work notices. `tasks` does not decide who gets notified.
- **`zammad`**: the contact-delivery port lets an answering module take over a contact message when the support mailbox is a help desk. That module installs the port from its own `onRegistered`, so `tasks` never names it. This module is the likely implementer, but the evidence here doesn't confirm it. Without a port, or if the port declines, the default is a to-do plus a mail to `NODE_SUPPORT_EMAIL`.
- **`account`**: `tasks` contributes to the account data export and erasure. Its emails follow the same language-as-argument rule as `@modules/account/emails`, and `audit.ts` points to `account/audit.ts` for the audit-augmentation approach.
- **Producer modules** (the graph links `orders`, `invoicing`, `delivery`, `users`, `notes`): `module.ts` wires up system tasks that are opened and closed in response to other modules' events. Each opener names its own route set, so `domain/routing.ts` keeps no list of task kinds. Check `module.ts` for which events each module actually contributes.
- **`src/infrastructure/` and shared factories**: the module builds on the shared CRUD repository, search-controller, and rate-limiter factories, plus the kernel registry, which schedules the job and reads the manifest.

## Where to start

- `module.yaml` and `module.ts` give the quickest overview of what the module declares and which events it reacts to.
- `domain/lifecycle.ts` and `domain/routing.ts` hold the core rules, the status doors and jurisdiction, that the rest of the module applies.

## Connected modules
```mermaid
flowchart LR
    m_src_modules_tasks["src/modules/tasks/"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>167 files"]
    m_src_modules["src/modules/<br/>267 files"]
    m_src_modules_account["src/modules/account/<br/>221 files"]
    m_src_modules_delivery["src/modules/delivery/<br/>102 files"]
    m_src_modules_invoicing["src/modules/invoicing/<br/>59 files"]
    m_src_modules_notes["src/modules/notes/<br/>54 files"]
    m_src_modules_notifications["src/modules/notifications/<br/>41 files"]
    m_src_modules_orders["src/modules/orders/<br/>159 files"]
    m_src_modules_users["src/modules/users/<br/>96 files"]
    m_src_modules_zammad["src/modules/zammad/<br/>40 files"]
    m_src_modules_tasks --- m_src
    m_src_modules_tasks --- m_src_infrastructure
    m_src_modules_tasks --- m_src_modules
    m_src_modules_tasks --- m_src_modules_account
    m_src_modules_tasks --- m_src_modules_delivery
    m_src_modules_tasks --- m_src_modules_invoicing
    m_src_modules_tasks --- m_src_modules_notes
    m_src_modules_tasks --- m_src_modules_notifications
    m_src_modules_tasks --- m_src_modules_orders
    m_src_modules_tasks --- m_src_modules_users
    m_src_modules_tasks --- m_src_modules_zammad
    style m_src_modules_tasks stroke-width:3px
```

[[target-repo_ROOT|/ (repository root)]] · [[target-repo_src|src/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules|src/modules/]] · [[target-repo_src_modules_account|src/modules/account/]] · [[target-repo_src_modules_delivery|src/modules/delivery/]] · [[target-repo_src_modules_invoicing|src/modules/invoicing/]] · [[target-repo_src_modules_notes|src/modules/notes/]] · [[target-repo_src_modules_notifications|src/modules/notifications/]] · [[target-repo_src_modules_orders|src/modules/orders/]] · [[target-repo_src_modules_users|src/modules/users/]] · [[target-repo_src_modules_zammad|src/modules/zammad/]]

## Files
- `src/modules/tasks/access.ts` — Decides who may see and work which task. Visitor tasks (inbox messages) are open to anyone who passes the route's `Task` rule. System tasks belong to a jurisdiction: only a caller holding the task's route set (administrators hold all) may see or work them. The file narrows which rows are visible so that route guards and queries stay consistent.
- `src/modules/tasks/asyncapi.domain-events.yaml` — An AsyncAPI fragment (not a full document) declaring the domain events the tasks module emits. Per its header comment, it is merged into the `domain-events` section of the shared domain-events contract and is backend-only. All events are sent over the `outbox` transport, so payloads are persisted and deliberately carry only closed codes and ids, never visitor text.
- `src/modules/tasks/audit.ts` — Declares the audit actions emitted by the tasks module and registers them with the app-wide audit type system via TypeScript module augmentation. Reads are audited as well as writes, because task rows hold a stranger's email and free text, so who viewed them is a data-protection question (see `docs/modules/tasks.md#personal-data`). The file points to `src/modules/account/audit.ts` for the rationale behind the augmentation approach.
- `src/modules/tasks/authorization-roles.yaml` — Declares which permissions each role holds from the `tasks` module. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` by `npm run regenerate`. The file's header points to `docs/understand/authorization-model.md` for the broader authorization model.
- `src/modules/tasks/authorization.yaml` — Declares the permission rules and permission sets for the `tasks` module. It defines which actions can be performed on `Task` subjects and bundles them into named sets that can be granted to callers.
- `src/modules/tasks/config.ts` — Declares the configuration for the tasks module: how long closed tasks are retained and how quickly contact-form messages are due (the response SLA). It exists so these two tunables are defined as validated, environment-driven settings in one place.
- `src/modules/tasks/contact-delivery.ts` — Defines the contact-delivery port: a hook that lets another module take over a contact-form message instead of it becoming a to-do, when the support mailbox is a help desk. Basic mode (no port installed, or a port that declines) is the default and remains the safety net: a to-do plus a mail to `NODE_SUPPORT_EMAIL`. The port is installed by the answering module from its own `onRegistered`, so `tasks` never names that module.
- `src/modules/tasks/controllers/delete-task.ts` — Express controller for `DELETE /tasks/:id` (permission `delete:Task`, staff). It permanently removes a task. It is written by hand instead of using `createDeleteController`, because that factory serves the soft/hard delete triplet and the tasks module has no soft-delete tier.
- `src/modules/tasks/controllers/get-task-summary.ts` — Express controller for `GET /tasks/summary`, which returns the counts shown on the staff badge. It delegates to the task service and wraps the result in a standard HTTP success response. Further documentation is referenced in the file's `@see` tag at `src/modules/tasks/model.ts`.
- `src/modules/tasks/controllers/get-task.ts` — Express controller for `GET /tasks/:id` (staff). It returns a single task from the staff queue within the caller's jurisdiction. When the task came from a visitor, the read is audited because it identifies a person.
- `src/modules/tasks/controllers/get-tasks.ts` — Controller for `GET /tasks` and `POST /tasks/search`, which serve the staff task queue in a query-string form and a DTO-body form. It is built on the shared search-controller factory and returns tasks within the caller's jurisdiction. Responses are never Redis-cached, because each answer is specific to one person's jurisdiction rather than shared site-wide.
- `src/modules/tasks/controllers/post-task-assign.ts` — Express controller for `POST /tasks/:id/assign`. It hands a task to one person; "taking" a task is simply assigning it to yourself. The route is staff-only, as stated in the doc comment.
- `src/modules/tasks/controllers/post-task-doors.ts` — Defines the three bodyless task status endpoints, `POST /tasks/:id/resolve`, `/mark-spam` and `/reopen`. All three share one handler shape: read the id, call the matching `taskService` method, and answer 200 with the resulting task. The file builds them from a single factory so the behavior stays identical across doors.
- `src/modules/tasks/controllers/post-task-note.ts` — Express controller for `POST /tasks/:id/notes`, which lets staff append a note to a task. Notes are append-only. The controller validates the task id and the request body, delegates to the task service, and returns the updated task.
- `src/modules/tasks/controllers/post-task-unassign.ts` — Express controller for `POST /tasks/:id/unassign` (staff-only, per its doc comment). It lets a caller give a task back by delegating to the task service and returning the updated task.
- `src/modules/tasks/controllers/post-task.ts` — Express controller for `POST /tasks`, the tasks module's single public write endpoint. It validates a contact-form body, hands it to the task service, and answers `202` with no body. Per the module docs, the route is mounted above the admin gate in `../routes` rather than exempted from it.
- `src/modules/tasks/domain/actions.ts` — Decides, on the server, which actions a caller may perform on a single task, so clients don't re-implement lifecycle rules. It is pure: the service resolves the caller's permissions once and passes them in as facts.
- `src/modules/tasks/domain/index.ts` — Barrel file for the tasks domain layer. It re-exports the pure rules (lifecycle, actions, ownership, routing, system openings) from one entry point. The domain layer is lint-guaranteed free of Express, Mongoose and every tier. The rules live here rather than inline in the service, so the export, the erasure and the doors all ask the same questions.
- `src/modules/tasks/domain/lifecycle.ts` — Defines a task's lifecycle as pure functions. `status` is read-only on the wire and changes only through three "doors" (`resolve`, `markSpam`, `reopen`) and through assignment (`new` <-> `in_progress`). Each door takes the task's facts and returns either the write it owes (a set/unset patch) or a refusal. Open = `new | in_progress`; closed = `resolved | spam`.
- `src/modules/tasks/domain/ownership.ts` — Defines the single rule for which tasks belong to a person. Both the data export and the erasure use it. The module is pure, so the two operations always agree on the set: export lists exactly what erase removes.
- `src/modules/tasks/domain/routing.ts` — Defines jurisdiction for tasks: which permission set works (reads and routes) a given task. Contact messages always use one fixed set. System tasks use the set named by their opener (`SystemOpening.routeSet`), so this file keeps no list of task kinds. A module that adds a kind supplies its own set. Admin holds every set by construction, so no admin special case is needed.
- `src/modules/tasks/domain/system.ts` — Defines, as pure data, what each system-owned situation opens as a task: the kind, the record it concerns, the permission set that works it, the staff-facing text, and the due date. A producer's event goes in and a task's first facts come out. The dedup key and the database write belong to other files. Each opener names its own route set, so this file needs no jurisdiction table of kinds.
- `src/modules/tasks/emails.ts` — Builds the finished copy of every email the tasks module sends to operators. Language is an argument and the output is resolved text, following the same rule as `@modules/account/emails`. The mails go to the main mailbox (`NODE_SUPPORT_EMAIL`), so they render in `NODE_DEFAULT_LOCALE`. The customer's own words are left untranslated, and the shared `footer` partial is skipped.
- `src/modules/tasks/events.ts` — Declares the domain event names the tasks module emits and a helper that builds the shared payload for task events. The events are defined in `./asyncapi.domain-events.yaml`, are internal only (no webhook carries them), and are consumed by `notifications` to produce staff work notices. Because of that, a task is never alerted twice (once from its producer event, once from here).
- `src/modules/tasks/frontend-links.yaml` — Declarative configuration listing the frontend routes associated with the tasks module: public static pages and staff-facing page URL templates for linked entities.
- `src/modules/tasks/index.ts` — Public barrel for the Tasks module. Its header comment states it is the only surface a sibling module may import, so other modules depend on `tasks` through this file rather than reaching into its internals.
- `src/modules/tasks/jobs.ts` — Declares the scheduled job owned by the `tasks` module: a sweep that sends overdue and due-soon task reminders. It exports the job declaration so the kernel registry can schedule it. The module doc points to `docs/reference/ops.md#scheduled-jobs`.
- `src/modules/tasks/model.ts` — Defines the Mongoose schema and model for the tasks module's single collection. A task is either a visitor's message or a situation the system opened. The file also declares the indexes, including the TTL (retention) indexes, and the serialization rules that turn stored documents into wire-format objects.
- `src/modules/tasks/module.ts` — Manifest entry for the `tasks` module, which handles contact requests: anyone can file one, and admins read and triage them. It declares to the kernel registry what the module mounts, configures, schedules, exports/erases as personal data, and subscribes to. It also wires up the system tasks opened and closed in response to other modules' events.
- `src/modules/tasks/module.yaml` — Declarative manifest for the `tasks` module. It describes the module as "situations someone must take and close": contact messages and system-opened tasks, routed to staff who hold the matching permission set. It declares the module's metadata, dependencies, scheduled job, and rate limits.
- `src/modules/tasks/openapi.yaml` — OpenAPI 3.1 contract for the `tasks` module (version `0.1.0`). It declares the module's HTTP operations, error codes, tag, and its contribution to the account data export. Tasks are "situations someone must take and close": messages visitors send to the team, and work the system opens for staff.
- `src/modules/tasks/presenter.ts` — Turns a stored task into the wire shape declared in `openapi.yaml`. It takes the stored fields and adds what is computed per reader or per read: `overdue`, `actions`, the assignee's name and the earlier tasks. The staff reads and every door share it.
- `src/modules/tasks/rate-limits.ts` — Defines the Tasks module's rate-limit budgets for the contact form (`POST /tasks`). Each budget is plain data (`RateLimitBudget`) built from generated values in `./rate-limits.generated` and turned into Express middleware by the shared `buildRateLimiter` factory, the same one other modules use.
- `src/modules/tasks/repository.ts` — Data-access layer for tasks. It builds the standard CRUD repository from the shared factory and adds the conditional status moves used by the task workflow, the claim operations used by the overdue and due-soon sweeps, the writes for system-generated tasks, and the bulk deletes and detaches used by personal-data erasure. Each move is a single `findOneAndUpdate` filtered on the status the caller read, so two concurrent clicks cannot both win.
- `src/modules/tasks/routes.ts` — Route table for the tasks module. It exposes one public route, the visitor contact form. Every other route is the operator's view of submitted tasks, mounted behind a single `router.use(getAuth, isAuthOrCredential)` gate. Each admin route states the one permission its action needs.
- `src/modules/tasks/services/contact.ts` — Handles creation of contact-form submissions as `contact` tasks. It stores the message, announces it as `task.opened` on the outbox in the same transaction, and provides the mail that carries the visitor's own words to the main support mailbox. It also screens for spam and can hand messages to an optional help desk port first.
- `src/modules/tasks/services/index.ts` — Barrel file that assembles the tasks module's service from one file per use case and exposes it as a single `taskService` object. It also re-exports the contact-delivery registration API. The business rules the use cases apply live in `../domain`.
- `src/modules/tasks/services/overdue.ts` — Implements the tasks module's reminder sweeps. An open task past its due date is announced once as `task.overdue`, and an open task about to fall due is announced once as `task.due_soon`. Both go through the outbox. The tasks engine owns the sweeps because it owns the due date (`dueAt`) and the "already notified" markers (`overdueNotifiedAt`, `dueSoonNotifiedAt`). Deciding who receives the events is left to `notifications`.
- `src/modules/tasks/services/personal-data.ts` — Implements the tasks module's two `personalData` halves: the data-subject export and the erasure. Both share `ownTasksFilter` and cover exactly the same set of tasks, so they live together.
- `src/modules/tasks/services/read.ts` — Implements the staff-facing read operations for tasks: a paginated search and a single-task read. Both are bounded by the caller's jurisdiction, so a caller only ever sees tasks inside their own scope.
- `src/modules/tasks/services/remove.ts` — Implements the staff-side delete for tasks. It loads a task, checks that the caller may see and delete it, permanently removes it, and records an audit entry on success.
- `src/modules/tasks/services/system.ts` — Opens and closes tasks that the system itself manages, regardless of who owns the underlying situation. A producer's event opens (or touches) one task per situation. The event that ends the situation closes it as `cleared`. Both halves are idempotent: a redelivered event (same `eventId`) changes nothing, racing events open a single task (unique `openKey`), and clearing a task staff already closed is a no-op.
- `src/modules/tasks/services/workflow.ts` — The write path for moving a task through its lifecycle: resolve, mark as spam, reopen, assign, unassign, add a note, and the staff badge's counts. Each move is a single conditional write filtered on the status the caller read, so concurrent clicks yield one success and one 409. The rules themselves (which status may go where, which stamps a move owes) live in `../domain`; this file wraps them with loading, authorization, persistence, audit, and events.
- `src/modules/tasks/staff-pages.ts` — Declares the two staff-facing screens the tasks module links people to: a single task page and a single account (user) page, such as the sender of a contact message. The link rows are read from this module's `frontend-links.yaml`.
- `src/modules/tasks/tests/contract/api.contract.test.ts` — Contract tests for the `/tasks` resource, which has a public write endpoint (`POST /tasks`, `security: []`) alongside admin-only endpoints. The tests check that the public response exposes no admin fields and that the admin routes return 401/403 instead of leaking a list. Records are created through the public endpoint, since no fixture builder exists, so the asserted payloads are what the app actually produces.
- `src/modules/tasks/tests/factories.ts` — Test-only helpers that write and read task documents directly in the test database. They create tasks the way a producer would have opened them, bypassing the domain rules a service enforces. They also let tests change task state or timestamps that normal code paths would not allow.
- `src/modules/tasks/tests/integration/accepted-response.test.ts` — Integration test that checks `POST /tasks` returns a bare 202 response: no `Content-Type` header and an empty body. It runs through the real route, so the idempotency ledger's capture and replay behavior is covered by the assertions too.
- `src/modules/tasks/tests/integration/contact-identity-rate-limit.test.ts` — Integration tests for `contactLimiters` in `src/modules/tasks/rate-limits.ts`. They check that the contact limiters enforce a per-identity (submitted email) budget in addition to the per-address budget from `submissionLimiter`. The address-only case is covered in `submission-rate-limit.test.ts`. The file also checks that the limiters are mounted on the real `POST /tasks` route.
- `src/modules/tasks/tests/integration/due-soon.test.ts` — Integration tests, run against a real test database, for the due-soon sweep (`taskService.remindDueSoon`). They check that an open task within three days of its deadline, and with a longer life than that, is announced once as `task.due_soon`. Every other task is left alone, and a task reminded early is still reminded when it goes overdue.
- `src/modules/tasks/tests/integration/erasure-notice.test.ts` — Integration test proving that when an account erasure deletes a user's contact messages (tasks), the support mailbox is told exactly once, identifying the deleted messages by `[#ref]` only. Erasure is driven through the real erasure paths of the `users` module, so the test shows the notice survives the transaction and the deferred step.
- `src/modules/tasks/tests/integration/export.test.ts` — Integration tests for the tasks module's contribution to a personal-data export. They check which tasks a person owns (by account id, or by address only once the account has proven that address), and what fields are exposed. The proof requirement exists so that signing up with a stranger's address can't be used to export that stranger's messages (GDPR Art. 12(6)).
- `src/modules/tasks/tests/integration/idempotent-note.test.ts` — Integration test for `POST /tasks/{id}/notes` when sent with an `Idempotency-Key` header. A task note has no delete endpoint, so a retry after a lost response must replay the original answer and not append the note a second time.
- `src/modules/tasks/tests/integration/model.test.ts` — Integration tests for the tasks Mongoose model. They check that the model creates the expected TTL (retention) indexes. They also check that task responses never leak `_id`/`__v`. This holds on both response paths: a hydrated document (`toJSON`) and a `.lean()` list result (mapped manually via `applyTaskTransform`).
- `src/modules/tasks/tests/integration/options-literal-subpath.test.ts` — Integration test asserting that an `OPTIONS` request to the literal sub-path `/tasks/summary` is matched to that literal route rather than the templated sibling `/tasks/{id}`. The sibling's methods therefore don't leak into the `Allow` header. The general rule is owned by a separate test, `tests/integration/method-not-allowed.test.ts`. This file covers the one literal/templated pair that the `tasks` module owns.
- `src/modules/tasks/tests/integration/overdue.test.ts` — Integration tests, run against a real test database, for the overdue sweep (`remindOverdue`). They check that an open task past its due date is announced once as `task.overdue`, stamped so it is never announced again, and that closed, not-yet-due, or due-date-less tasks are left alone.
- `src/modules/tasks/tests/integration/ownership.test.ts` — Integration tests for task ownership in the tasks module. They check that `POST /tasks` records the signed-in sender's account as `subjectId`. They also check that the tasks module's personal-data erase hook removes exactly the set of tasks that its export (`collect`) lists, and that erasure behaves correctly for system tasks about a person.
- `src/modules/tasks/tests/integration/schema-contract.test.ts` — Integration test for the tasks Mongoose schema's own declared behaviour (defaults, `required` fields, `select: false` on credentials, per the module docblock). It runs against a real Mongo instance rather than a mock, because these are Mongoose behaviours and a mocked model would only assert the mock's idea of them. The only test currently in the file covers JSON serialisation.
- `src/modules/tasks/tests/integration/service.test.ts` — Integration tests for `taskService` against a real test database. They pin the behavior of `create` (normalization, due dates, the `task.opened` announcement, the outbox row, the honeypot disposition), `mailMainMailbox`, and, per the header, the staff search and `removeById`. The doors (the entry points that call the service) are tested in their own file. The visible part of the file stops partway through the honeypot cases.
- `src/modules/tasks/tests/integration/submission-rate-limit.test.ts` — Integration tests for `submissionLimiter`, the rate-limit budget on `POST /tasks`. They send real requests through `express-rate-limit`'s middleware and verify that the budget is spent on every request, including successful ones. This is the opposite of `credentialLimiters`, which use `skipSuccessfulRequests`. The guarded regression is mounting `credentialLimiters` on `POST /tasks`: abusive contact-form submissions return `201`, so none of them would be counted.
- `src/modules/tasks/tests/integration/system-sources.test.ts` — Integration test for the engine that opens and closes system tasks, using the tasks module's own situation, a failed account export. It runs the way production does: real modules are registered, a producer's domain event is emitted with an outbox-style `eventId`, and the resulting task is read back from MongoDB. It pins what opens a task, what clears it, the dedup behavior, and that staff closing a task first wins.
- `src/modules/tasks/tests/integration/workflow.test.ts` — Integration tests for the doors that move a task through its lifecycle: resolve, markSpam, reopen, assign, unassign, note, plus the staff badge. They pin the stamps each move owes (`closedAt`, `resolution`, `respondedAt`, the dedup `openKey`), the 409 returned on repeats, the reopen collision, jurisdiction (out-of-set tasks are 404), and the audit row each move writes.
- `src/modules/tasks/tests/unit/emails.test.ts` — Unit tests for the contact-request notification email built by `contactRequestEmail` and the erasure notice built by `erasureNoticeEmail`. The contact mail goes to an operator rather than a customer. The tests pin down how its subject, data fields, plain-text part and fallbacks are produced.
- `src/modules/tasks/tests/unit/lifecycle.test.ts` — Unit tests for the task lifecycle in `src/modules/tasks/domain/lifecycle.ts`. The tests are pure, with no mocks and no database. They cover which status transitions are allowed, which timestamps and fields each transition sets or clears, and how the dedup key is built.
- `src/modules/tasks/tests/unit/rate-limits.test.ts` — Unit tests that pin the relationships between the contact-form rate-limit budgets declared in `src/modules/tasks/rate-limits.ts`. They check that the contact budgets stay well below the general browsing budget, and that the address-block budget stays above the address budget it widens. Behavioural checks (spent by success, keyed on identity/address/block) are deliberately left to integration tests.
- `src/modules/tasks/tests/unit/routes.test.ts` — Unit tests for the tasks module's route table. They check which endpoints `router` mounts, in what order, and which middleware each route carries. The assertions are positional because `routes.ts` mounts one public route (the visitor contact form, `POST /`) and then applies `router.use(getAuth, isAuthOrCredential)` plus a per-route `requirePermission('tasks.*')`. Everything below that mount is protected only by its position, so a wrong ordering would pass silently without these tests.
- `src/modules/tasks/tests/unit/routing.test.ts` — Unit tests for task routing and jurisdiction. They check that contact messages and system tasks are routed to real permission sets, that an administrator holds every set a task can be routed to, and that a caller sees a task only if they hold its route set (visitor tasks are the exception).
- `src/modules/tasks/tests/unit/schema-contract.test.ts` — Unit test that pins the contract of `taskSchema` (the Mongoose-style schema for tasks, which originate from a contact form). It records the decisions about who can reach operators: a reply address, subject and message are needed, while name is optional. It also locks down status enum/defaults, indexes, and TTL/retention behavior.
- `src/modules/tasks/tests/unit/system-openings.test.ts` — Pure unit tests (no mocks, no database) for the openings that the `tasks` module itself owns, defined in `src/modules/tasks/domain/system.ts`. It checks what each situation opens: kind, linked record, route set, subject, due date, and message content. It also tests `clear`, which closes an opening when the situation no longer owes it. Per the header comment, a module's own openers are tested beside the module that owns them.
- `src/modules/tasks/views.ts` — Builds the reader-facing "view" of a stored task: the assignee's username and the list of `actions` the caller's standing allows. It batches the assignee lookup into one query per page and resolves the caller's standing once, so rendering a page of rows doesn't cost one lookup or ability per row.

---
[[target-repo_INDEX|← target-repo index]]
