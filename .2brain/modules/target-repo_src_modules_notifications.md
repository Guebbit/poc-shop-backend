---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: src/modules/notifications/
files: 41
updated: 2026-12-14T16:58:08.160485+00:00
---

# src/modules/notifications/

## Purpose

The notifications module owns the per-user in-app notification inbox (the "bell") and the staff "work notices" that sit alongside it. It stores notifications as a `code` plus `params` (never translated text), exposes them over REST, and pushes every change live to the owner's open browser tabs over a per-user Server-Sent Events stream. Producing modules mostly don't call it directly: they emit domain events, and this module's subscribers turn those into inbox rows.

## Key parts

- **Contracts**: `openapi.yaml` describes the REST endpoints, the module's section of the account data export, and its own schemas. `asyncapi.yaml` describes the SSE stream at `/notifications/stream`. `frontend-links.yaml` maps frontend page identifiers to URL path templates for staff-facing pages.
- **Module wiring**: `module.ts` is the manifest. It registers routes, the config slice, personal-data handling, domain-event subscriptions, and locale/template directories. `routes.ts` defines the table mounted at `/notifications`; every route needs only a signed-in account. `index.ts` is the barrel, and the only surface sibling modules may import.
- **HTTP layer**: `controllers/` holds thin adapters for list, get, delete one, delete all (optionally by `audience`), read-all, and the SSE stream. The stream authenticates by refresh cookie because `EventSource` cannot send an `Authorization` header. `presenter.ts` builds the wire shape field by field so nothing outside the contract leaks.
- **Data**: `model.ts` is the Mongoose model, one row per message per user. `repository.ts` keys nearly every method by `userId`, so another user's row reads as "not found". The exception is `deleteSummaries`, which is keyed by `dedupeKey`. `config.ts` sets the per-user inbox cap, the staff work-notice cap, and how long notices live, all from environment variables.
- **Services** (`services/`):
  - `inbox.ts` writes, reads, deletes, and erases notifications, and publishes each change to the owner's open streams.
  - `staff.ts` finds the site members whose role does a given kind of work and writes one deduplicated notice per recipient.
  - `stream.ts` runs live SSE delivery, keeping a map of connections keyed by user. Frames cross processes over Redis pub/sub.
  - `subscribers.ts` maps core domain events to staff notices: webhook auto-disabled, outbox event dead, and task opened, due soon, overdue, and assigned.
  - `index.ts` assembles these into the `notificationsService` facade.
- **Staff routing and email**: `staff-routing.ts` is the single place to audit who is told for the core notices: audience, whether mailed, severity, and frontend link. `emails.ts` builds the one email a notice can send, in the recipient's language. Only routes marked `email: 'now'` are mailed.
- **Test support**: `factories.ts` is a row builder that is kept out of the barrel and bypasses the cap and live push. `tests/factories.ts` persists those rows, and `tests/spec-world.ts` seeds an unread notification for the sweeps. The tests cover contract, unit, and integration levels, including the stream cap, staff notices, and the task alert, due-soon, and overdue flows.

## How it connects

- **`src/modules/tasks/`**: Task events (opened, due soon, overdue, assigned) are turned into staff notices by `services/subscribers.ts`. Integration tests drive the tasks service (`taskService.remindDueSoon()` and `remindOverdue()`) and check the resulting bell and mail.
- **`src/modules/webhooks/`**: A webhook being auto-disabled is one of the core events `subscribers.ts` turns into a staff notice.
- **`src/modules/users/`** and **`src/modules/account/`**: The staff-notice code looks up site members by role and permission sets. Notices are delivered to the signed-in account, and the module contributes its own section to the account data export and handles erasure of personal data.
- **`src/infrastructure/`**: Supplies shared pieces this module builds on: config validation, the repository factory, Redis pub/sub for cross-process stream frames, and the mail queue.
- **`src/modules/`** (siblings generally): Other modules may import only the `index.ts` barrel. A sibling that adds its own notices calls `notificationsService.notifyStaff` or `create` with its own routing, and ships its own wording next to the notice code.

## Where to start

- `module.ts` shows everything the module registers with the kernel (routes, events, config, locales) in one place.
- `services/index.ts`, then `services/inbox.ts`, shows the `notificationsService` surface that controllers and other modules call.

## Connected modules
```mermaid
flowchart LR
    m_src_modules_notifications["src/modules/notifications/"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>167 files"]
    m_src_modules["src/modules/<br/>267 files"]
    m_src_modules_account["src/modules/account/<br/>221 files"]
    m_src_modules_tasks["src/modules/tasks/<br/>69 files"]
    m_src_modules_users["src/modules/users/<br/>96 files"]
    m_src_modules_webhooks["src/modules/webhooks/<br/>72 files"]
    m_src_modules_notifications --- m_src
    m_src_modules_notifications --- m_src_infrastructure
    m_src_modules_notifications --- m_src_modules
    m_src_modules_notifications --- m_src_modules_account
    m_src_modules_notifications --- m_src_modules_tasks
    m_src_modules_notifications --- m_src_modules_users
    m_src_modules_notifications --- m_src_modules_webhooks
    style m_src_modules_notifications stroke-width:3px
```

[[target-repo_ROOT|/ (repository root)]] · [[target-repo_src|src/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules|src/modules/]] · [[target-repo_src_modules_account|src/modules/account/]] · [[target-repo_src_modules_tasks|src/modules/tasks/]] · [[target-repo_src_modules_users|src/modules/users/]] · [[target-repo_src_modules_webhooks|src/modules/webhooks/]]

## Files
- `src/modules/notifications/asyncapi.yaml` — The notifications module's AsyncAPI 3.0.0 contract for the per-user SSE stream served at `/notifications/stream`. It is a complete, standalone document (lintable via `npm run lint:asyncapi:modules`), mirroring how `./openapi.yaml` is a complete OpenAPI document. The bundler merges its channels, operations and components into the repo-root contracts. A frame reaches only the connections of the user it concerns.
- `src/modules/notifications/config.ts` — Declares the notifications module's configuration: how many notifications a user keeps in their inbox, and how many staff "work notices" a staff member keeps alongside them, plus how long those notices live. Values come from environment variables, validated and given defaults by the shared config infrastructure.
- `src/modules/notifications/controllers/delete-notification.ts` — Express controller for `DELETE /notifications/:id`. It is a thin HTTP adapter over `notificationsService.remove`, letting a caller delete one of their own notifications. An id belonging to another user gets the same 404 as one that does not exist.
- `src/modules/notifications/controllers/delete-notifications.ts` — Express controller for `DELETE /notifications`. It is a thin HTTP adapter that deletes (dismisses) all of the caller's notifications, optionally limited to a single `audience`, by delegating to `notificationsService.dismissAll`.
- `src/modules/notifications/controllers/get-notification.ts` — Express controller for `GET /notifications/:id`. It is a thin HTTP adapter over `notificationsService.get`. It returns one of the caller's own notifications. An id that belongs to someone else gets the same 404 as an id that does not exist.
- `src/modules/notifications/controllers/get-notifications-stream.ts` — Express controller for `GET /notifications/stream`. It opens the caller's Server-Sent Events (SSE) stream and ties the stream's periodic permission recheck to the same refresh cookie that authenticated the request. Cookie auth is used because an `EventSource` cannot send an `Authorization` header.
- `src/modules/notifications/controllers/get-notifications.ts` — Controller for `GET /notifications`. It is a thin HTTP adapter that returns the authenticated user's own inbox plus the work notices they hold the sets for, newest first. All logic lives in the notifications service.
- `src/modules/notifications/controllers/post-read-all.ts` — Express controller for `POST /notifications/read-all`. It is a thin HTTP adapter that marks every unread notification of the authenticated caller as read by delegating to `notificationsService.readAll`.
- `src/modules/notifications/emails.ts` — Builds the single email a staff work notice can send: a short "what happened" summary plus a link to the screen where the notice is handled, written in the recipient's language. Only notices whose route says `email: 'now'` are mailed; the rest appear in the bell only. The wording comes from the notice code's own dictionary path, so any module that adds notices ships its copy next to them.
- `src/modules/notifications/factories.ts` — Test and seed helper that builds notification rows. It is reachable at `@modules/notifications/factories` and is deliberately kept out of the module barrel. It writes rows directly, so it bypasses the cap and the live push that a service enforces.
- `src/modules/notifications/frontend-links.yaml` — A small YAML configuration file that maps frontend page identifiers to URL path templates for the notifications module. It currently defines links to staff-facing pages.
- `src/modules/notifications/index.ts` — Public barrel for the notifications module. Per its doc comment, it is the only surface sibling modules may import. A sibling that wants to tell a user something usually emits a domain event. One that writes a notice itself, or reads who works a set, calls the service published here.
- `src/modules/notifications/model.ts` — Defines the Mongoose model and TypeScript types for notifications. A notification is one row per message per user. It stores a `code` and its `params`, never the translated sentence. The frontend translates the code from its own locale files, so stored rows survive language changes.
- `src/modules/notifications/module.ts` — Manifest entry for the notifications module, which owns the per-user notifications inbox. It registers the module's routes, config slice, personal-data handling, domain-event subscriptions, and locale/template directories with the kernel. Events write inbox rows, so producing modules don't depend on the inbox. The module also carries staff work notices (`audience: staff`).
- `src/modules/notifications/openapi.yaml` — This is the OpenAPI 3.1 contract for the notifications module. It defines the REST endpoints for the signed-in user's in-app notifications, including the staff "work notices". It also declares the module's tag, its section of the account data export, and the schemas used only by these paths. The live SSE stream is documented separately in `asyncapi.yaml`.
- `src/modules/notifications/presenter.ts` — Converts stored notification documents into the wire shape declared by `openapi.yaml`. The response is built field by field rather than serialized, so a field the contract doesn't name can never leak through.
- `src/modules/notifications/repository.ts` — Notification repository: the factory's standard CRUD plus the inbox-specific writes. Nearly every method is keyed by `userId`, so reading or removing another user's row yields "not found" because of how the query is built, not because a caller remembered to check. The exception is `deleteSummaries`, which is keyed by `dedupeKey` across all recipients.
- `src/modules/notifications/routes.ts` — Defines the Express route table for the notifications module, mounted at `/notifications`. Every route needs only a signed-in account. Inboxes are scoped to the caller by the service, so the module declares no permission rule.
- `src/modules/notifications/services/inbox.ts` — The notifications inbox service: it writes, reads, deletes and erases notifications. Every change is also published to the owner's open streams, so a second tab stays in sync with the first.
- `src/modules/notifications/services/index.ts` — Barrel and public facade for the notifications service. It assembles the functions from the sibling files (`inbox`, `staff`, `stream`, `subscribers`) into a single `notificationsService` object. Controllers and other modules call through this object rather than importing the bare functions.
- `src/modules/notifications/services/staff.ts` — Implements "work notices" for staff. It finds the members of a site whose role does a given kind of work and who can act today, then writes one notice per recipient. Each notice is deduplicated per situation, however often the event is delivered. Writing the notice row is what counts as telling someone. The optional email is a courtesy: if it can't be queued, the failure is logged and never raised.
- `src/modules/notifications/services/stream.ts` — Live delivery of notifications over Server-Sent Events, one stream per open browser tab, routed by user so a frame reaches only the connections of the user it concerns. It follows the same pattern as the observability stream (`src/modules/observability/services/stream.ts`), but keeps a `Map` keyed by user instead of a flat `Set`. Across processes (copies, the cron container) frames travel over Redis pub/sub.
- `src/modules/notifications/services/subscribers.ts` — Maps domain events to in-app staff notices for the notices every project has: webhook auto-disabled, outbox event dead, and task opened, due soon, overdue and assigned. Each export is a handler that turns an event payload into a call to the staff-notification writers in `./staff`. The module's `subscribe()` wires these handlers to the bus. Project-specific notices are not defined here. They live in the module that adds them and call `notificationsService.notifyStaff` / `create` with their own routing.
- `src/modules/notifications/staff-routing.ts` — Single place to audit "who is told" for the work notices every project ships with. For each core staff notice it declares the audience (permission sets), whether it is mailed, its severity, and where it links in the frontend. Modules that add their own notices keep their own tables and pass them in per call (`StaffNotice.route`, `StaffNotice.link`); this file lists none of them. Mail rule: `now` only where someone must act soon (money, a legal clock, security); everything else is inbox-only.
- `src/modules/notifications/tests/contract/api.contract.test.ts` — HTTP-level contract tests for the `/notifications` routes. Each route answers either the inbox shape or a 204 with no body, and these tests make sure every contract branch, including the refusals (401, 404, 422), is reached over HTTP. Ownership and cap rules are covered in the integration suite, not here.
- `src/modules/notifications/tests/factories.ts` — Test helpers that persist notifications to the test database. The pure builder lives one level up, in `src/modules/notifications/factories.ts`. This file only takes what that builder returns and saves it through the real repository.
- `src/modules/notifications/tests/integration/options-literal-subpath.test.ts` — Integration test that checks that for an `OPTIONS` request, the literal sub-path `/notifications/read-all` takes precedence over its templated sibling `/notifications/{id}`. The sibling's methods must not appear in the `Allow` header. The general rule is covered by `tests/integration/method-not-allowed.test.ts`. This file covers the one literal/templated pair in the contract that the `notifications` module owns.
- `src/modules/notifications/tests/integration/service.test.ts` — Integration tests for `notificationsService`, run against a real test database. They check that an inbox belongs only to its owner (another user's id gets a 404, never a delete), that it stays bounded by a per-user cap, and that changes are pushed to the owner's open streams.
- `src/modules/notifications/tests/integration/staff.test.ts` — Integration test for staff "work notices" in the notifications module. It registers the real modules (`registerModules(enabledModules)`) and emits domain events at one end. It then reads each member's notification "bell" through `notificationsService` at the other end. It covers who gets notified, deduplication on redelivery, mail behavior, retention, the data export, and role- and tenant-based visibility.
- `src/modules/notifications/tests/integration/stream-cap.test.ts` — Integration test for the cap on held live notification streams (`GET /notifications/stream`), exercised through the real route over a real socket. It checks that an account past its share is refused with a 429 and a wait, that a closed stream frees its slot, and that a process-wide ceiling answers 503. The module doc says nothing else limits an account holding streams open, because the request limiter counts opens and never holds.
- `src/modules/notifications/tests/integration/task-alerts.test.ts` — Integration test for task alerts, run the way production runs them. It registers the real modules, then files a contact message through the tasks module or hands a task to a colleague. It checks the outcome in the staff bell and in the mock mail queue. It covers three things:
- `src/modules/notifications/tests/integration/task-due-soon.test.ts` — Integration test for the "due soon" reminder. It runs the flow the way production does: a task's deadline is set about two days out, then `taskService.remindDueSoon()` (the tasks sweep) runs. It checks that the right people are told exactly once, both in the notification bell and by email. It also checks how privacy requests and ordinary contact messages are treated.
- `src/modules/notifications/tests/integration/task-overdue.test.ts` — Integration test for the overdue-task reminder. It drives the flow as production does: a task is opened and alerted, its due date is backdated, and the tasks sweep (`taskService.remindOverdue()`) runs. It checks that the reminder reaches the same people as the opener (bell and mail), is sent once, is never sent for a closed task, and falls back as the opener does when nobody can be told.
- `src/modules/notifications/tests/spec-world.ts` — Declares what the `notifications` module contributes to the sweeps' shared test "world". It seeds one unread notification owned by the account the sweep runs as, so that every `/notifications/...` path has a real record to resolve its ID parameter against.
- `src/modules/notifications/tests/unit/get-notifications-stream.test.ts` — Unit tests for the `GET /notifications/stream` controller (`getNotificationsStream`). They verify that the handler passes the raw response, the caller's id and a permission-recheck callback to the notifications streamer without writing to the response itself. They also verify that it fails closed with a 401 when the request lacks what `requireSessionViaCookie` normally sets.
- `src/modules/notifications/tests/unit/presenter.test.ts` — Unit tests for the notification presenter. They pin the wire shape of a notification: the view is built field by field (not serialized), so nothing outside the contract can leak, and `readAt` is absent (never `null`) while the notification is unread.
- `src/modules/notifications/tests/unit/repository.test.ts` — Unit tests asserting that `notificationRepository` methods given a malformed user id fail as a promise rejection rather than a synchronous throw. This matters because `toObjectId` runs inside an `async` method, and a promise chain at the call site only handles rejections. No database is touched; the id is refused before a query is built.
- `src/modules/notifications/tests/unit/routes.test.ts` — Unit test that pins the authentication guards on the notifications route table. It checks that every inbox route requires a bearer session with no permission rule, and that the SSE stream authenticates by refresh cookie instead of a bearer token (an `EventSource` cannot send the header).
- `src/modules/notifications/tests/unit/schema-contract.test.ts` — Unit test pinning the declarative contract of `notificationSchema`: required paths, defaults, enums, refs, indexes and timestamp options. It checks the schema declarations rather than document validation, so a dropped enum or flipped index direction fails here even though no valid fixture would change.
- `src/modules/notifications/tests/unit/staff-routing.test.ts` — Unit tests that audit the "who is told" routing table for staff notices that every project has. They check that every notice has a route and that each route names permission sets that exist. They also check that notices that mail have the wording to do it in every served language (`en`, `it`). Notices owned by other modules are audited beside those modules, not here.
- `src/modules/notifications/tests/unit/stream.test.ts` — Unit tests for the per-user SSE hub in `@modules/notifications/services/stream`. They check three behaviors that fail silently from the outside: the wire format of frames, routing of frames to only the intended user, and teardown on disconnect. Fake timers and a hand-built Express response let the exact bytes written be asserted.

---
[[target-repo_INDEX|← target-repo index]]
