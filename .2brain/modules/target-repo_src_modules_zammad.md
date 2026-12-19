---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: src/modules/zammad/
files: 40
updated: 2026-12-19T12:57:51.591701+00:00
---

# src/modules/zammad/

## Purpose

The `zammad` module is an optional help-desk integration behind the contact form. When `NODE_ZAMMAD_URL` is set, contact messages become tickets in a self-hosted Zammad instead of to-dos. It also keeps Zammad's copy of a customer within the site's erasure, export and profile rules. When the URL is unset, the module is inert and basic mode applies (support mailbox plus contact to-do). The module owns delivery and personal-data bookkeeping only. Replies, status and customer history stay in Zammad.

## Key parts

- **Manifest and contract**: `module.yaml` and `module.ts` declare the module, its dependencies and its jobs. `openapi.yaml` serves no routes. It only contributes the `zammad` section to the account export (`POST /account/export`). `index.ts` exports a single symbol, `zammadService`.
- **Configuration**: `config.ts` holds typed settings, all keyed off `NODE_ZAMMAD_URL`. A URL requires the API token and group.
- **Zammad adapter**: `client.ts` is the only file that speaks HTTP to Zammad. It applies a hard timeout, validates answers with Zod, and uses one error type that says whether the outcome is unknown. It is called from sweeps, never inside a request.
- **Persistence**: `model.ts` defines five Mongoose collections (queued contact messages, customer mapping, profile-sync queue, erase jobs, setup marker). `repository.ts` is the data-access layer. Sweeps claim rows with a lease token, and finishing writes filter on that token.
- **Services** (`services/`), assembled into `zammadService` by `services/index.ts`:
  - `handover.ts`: stores a pending row, then sends it as a ticket. It retries with backoff and falls back to basic mode after the last retry.
  - `profile-sync.ts`: keeps the customer's email in step with the account.
  - `erase-job.ts`: deletes the customer through Zammad's Data Privacy task after an account erasure.
  - `retention.ts`: the daily pass that files Data Privacy tasks for old tickets, ticketless customers and suspected spam.
  - `personal-data.ts`: export and erase hooks.
  - `export-section.ts`: reads Zammad live for the export, and the whole export fails if Zammad can't be read.
  - `setup.ts`: the `zammad:setup` task, which creates ticket fields and settings using a one-off admin token.
- **Scheduling and observability**: `jobs.ts` declares the sweeps (hand-over, profile sync, erasures, daily retention). `metrics.ts` computes four gauges from the database at scrape time, because the cron container isn't scraped. `alerts.yaml` and `alerts.test.yaml` hold the matching Prometheus rules and tests, which `npm run regenerate` joins into the files under `docker/observability/`.
- **Audit**: `audit.ts` registers the restoration-log action by declaration merging. It is written when erasures are replayed after a Zammad restore.
- **Tests** (`tests/`): `integration/` runs against a Zammad stub (`harness.ts`) and a real test database. `real-zammad/` runs against a booted Zammad via `npm run test:zammad`. `unit/` covers the config boot check.

## How it connects

- **`tasks`**: the module installs a port in `tasks`, so contact submissions are routed to it. Spam handling and the basic-mode fallback (to-do plus link-only mail) go back through `tasks`. The tests use `POST /tasks` and the tasks submit service.
- **`account` and `users`**: the module listens to an event for email changes and hooks into account export and hard erasure. The erase job is written inside the erasure transaction. `audit.ts` follows the pattern in `src/modules/account/audit.ts`.
- **`delivery`**: the fallback sends a link-only mail, and retries reuse the outbox backoff and `NODE_OUTBOX_MAX_ATTEMPTS`.
- **`src/infrastructure/` and the kernel registry**: the registry picks up the job declarations. The Prometheus rules are merged into `docker/observability/`.
- **Other modules**: nothing imports from this module except through `zammadService`, so siblings have nothing to import.

## Where to start

- `module.ts`: the module's intent and the inert versus enabled behavior.
- `services/handover.ts`: the main flow, from a contact message to a ticket, with its retry and fallback logic. Read `client.ts` next for the Zammad boundary.

## Connected modules
```mermaid
flowchart LR
    m_src_modules_zammad["src/modules/zammad/"]
    m_scripts["scripts/<br/>129 files"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>168 files"]
    m_src_modules_account["src/modules/account/<br/>220 files"]
    m_src_modules_delivery["src/modules/delivery/<br/>102 files"]
    m_src_modules_tasks["src/modules/tasks/<br/>69 files"]
    m_src_modules_users["src/modules/users/<br/>97 files"]
    m_src_modules_zammad --- m_scripts
    m_src_modules_zammad --- m_src
    m_src_modules_zammad --- m_src_infrastructure
    m_src_modules_zammad --- m_src_modules_account
    m_src_modules_zammad --- m_src_modules_delivery
    m_src_modules_zammad --- m_src_modules_tasks
    m_src_modules_zammad --- m_src_modules_users
    style m_src_modules_zammad stroke-width:3px
```

[[target-repo_ROOT|/ (repository root)]] · [[target-repo_scripts|scripts/]] · [[target-repo_src|src/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules_account|src/modules/account/]] · [[target-repo_src_modules_delivery|src/modules/delivery/]] · [[target-repo_src_modules_tasks|src/modules/tasks/]] · [[target-repo_src_modules_users|src/modules/users/]]

## Files
- `src/modules/zammad/alerts.test.yaml` — Promtool-style unit tests for the Zammad alert rules defined in `src/modules/zammad/alerts.yaml`. Per the header comment, these cases are joined into `docker/observability/prometheus.alert-rules.test.yaml` by `npm run regenerate`. The file holds cases only. `rule_files` and the evaluation interval belong to the root file.
- `src/modules/zammad/alerts.yaml` — Defines the Prometheus alert group `zammad.rules` for the Zammad help-desk integration. It covers two flows: contact-message hand-over and account-erasure tasks. `npm run regenerate` joins the group into `docker/observability/prometheus.alert-rules.yaml`. The file holds rules only. The header and any other groups belong to the root file.
- `src/modules/zammad/audit.ts` — Declares the audit actions the Zammad module emits and registers them into the app-wide audit action type by declaration merging. Currently there is one action: the restoration log written when erasures are replayed after a Zammad restore. ISO/IEC 27701 asks for this log whenever erasures are applied again after a restore. The file's header points to `src/modules/account/audit.ts` for the rationale behind the augmentation pattern, and to `docs/operate/zammad.md#restore`.
- `src/modules/zammad/client.ts` — The Zammad adapter: the only file that speaks HTTP to Zammad. It wraps `fetch` with a hard timeout, validates every answer with Zod, and reports failures through a single error type that says whether the outcome is unknown. It is never called inside a request. The hand-over and the profile sync call it from a sweep.
- `src/modules/zammad/config.ts` — Defines the Zammad hand-over module's settings and exposes typed accessors for them. Everything hangs on `NODE_ZAMMAD_URL`: when it is unset the module is inert and only basic mode (the support mailbox and the contact to-do) applies.
- `src/modules/zammad/index.ts` — Public barrel for the Zammad module. It re-exports the single symbol the rest of the codebase is meant to use, `zammadService`. The module comment says nothing else depends on it: it installs a port in `tasks` and listens to an event, so sibling modules have nothing to import.
- `src/modules/zammad/jobs.ts` — Declares the scheduled jobs owned by the `zammad` module. These are the safety-net minute pass that hands waiting messages over (the nudge after the `202` is the fast path), the pass that keeps customer profiles current, the erase sweep, and the daily retention pass. The kernel registry picks these declarations up and runs them.
- `src/modules/zammad/metrics.ts` — Defines four Prometheus gauges for the Zammad integration (contact hand-over and erase jobs). The gauges are computed at scrape time from the database rather than updated as counters. The sweeps run in the cron container, which Prometheus does not scrape, so a counter incremented there would never be seen. The app process serves the values whichever process did the work. They back the alerts `ZammadHandoverStuck`, `ZammadHandoverFellBack`, `ZammadEraseFailed` and `ZammadEraseStuck`. The file's `@see` points to `docs/modules/zammad.md#watching-it`.
- `src/modules/zammad/model.ts` — Defines the five Mongoose collections the Zammad module owns. They cover delivery and erasure bookkeeping (queued contact messages, customer mapping, profile-sync queue, erase jobs, setup marker), not ticket data. Each queue-like collection carries retry and lease fields so sweeps can claim and drain rows.
- `src/modules/zammad/module.ts` — Manifest entry for the optional Zammad help-desk module behind the contact form. While `NODE_ZAMMAD_URL` is unset the module is inert and basic mode (support mailbox plus the contact to-do) applies. When the URL is set, contact messages go to Zammad as tickets instead of the to-do, handed over by a sweep. Zammad is the fallback to basic mode when it will not accept a ticket. The module owns delivery only. Replies, status and customer history stay in Zammad.
- `src/modules/zammad/module.yaml` — Module manifest for the optional Zammad help-desk integration. It hands contact-form messages to a self-hosted Zammad and keeps Zammad's copy of a customer within the site's erasure, export and profile rules. It declares the module's summary, subdomain, tags, dependencies and scheduled jobs.
- `src/modules/zammad/openapi.yaml` — Module contract for the Zammad (help desk) module. It serves no route (`paths: {}`). It contributes the `zammad` section of the account data export (`POST /account/export`), which the bundler adds to `AccountExportResponse`. Removing the module removes the section.
- `src/modules/zammad/repository.ts` — The single data-access layer for the Zammad module's five Mongoose collections (contacts, customers, erase jobs, profile syncs, setup). The sweeps claim rows with a lease (one atomic update stamps a token and an expiry), so two runners never send the same message. Writes that finish a row filter on the lease token, so a runner whose lease lapsed cannot undo a newer attempt.
- `src/modules/zammad/services/erase-job.ts` — Implements the erase job for erased accounts. The account's Zammad customer is deleted through Zammad's own Data Privacy task, which removes the customer, their tickets and articles, their index entries and what only they referred to. The erase hook writes a job row inside the erasure's transaction. A leased sweep then files one task per customer and follows it to `completed`. The file owns the `zammaderasejobs` rows and their states (`pending`, `completed`, `failed`).
- `src/modules/zammad/services/export-section.ts` — Builds the Zammad (help desk) half of a person's account data export (GDPR Art. 15 and 20). It reads Zammad live through its API on every export (no caching) and returns the person's customers, their tickets, all articles (internal notes included, staff authors omitted), and the files the customer themselves sent. If Zammad cannot be read, the error propagates so the whole export fails, since a partial export must never look complete.
- `src/modules/zammad/services/handover.ts` — Turns a contact message into a Zammad ticket without the visitor's request waiting on Zammad. A pending row is stored, then a nudge or a sweep claims it and sends it. On success the row is deleted. On failure it is rescheduled using the outbox backoff. After the last retry the message falls back to "basic mode": a to-do plus a link-only mail. The module doc points to `docs/modules/zammad.md#the-hand-over`.
- `src/modules/zammad/services/index.ts` — Barrel file that assembles the Zammad module's services into one object, `zammadService`. Each use case lives in its own file, and this file re-exposes them through a single surface. The module's jobs, port and hooks call through that surface.
- `src/modules/zammad/services/personal-data.ts` — Implements the Zammad module's personal-data hooks: collecting what the module holds about a person for a data export, and erasing it during a hard account delete. The module holds three things about a person: pending contact messages not yet handed over, the Zammad customer id their account maps to, and Zammad's own copy, which is read live for the export.
- `src/modules/zammad/services/profile-sync.ts` — Keeps a Zammad customer's email in step with the account it is mapped to. When an account's email changes, the file records a pending sync row. A scheduled sweep then reads the account's current address and overwrites the customer's with it. The event carries only field names, never values, so a stale event cannot write stale data. A burst of changes collapses into one call. Only the email is sent.
- `src/modules/zammad/services/retention.ts` — The daily retention pass for Zammad. Zammad has no retention of its own, so this file measures each window itself and asks Zammad to delete expired data by filing Data Privacy tasks, the same mechanism the erase job uses. It covers three rules: old tickets, ticketless customers, and suspected spam.
- `src/modules/zammad/services/setup.ts` — Implements the `zammad:setup` task. It idempotently creates or updates the ticket fields this app needs in Zammad, because Zammad silently drops fields it does not know. It also sets the system setting that retention's "last contact" clock depends on, and grants the integration role group access. A technician runs it once with an ADMIN token that is used only for that run. The runtime token has no `admin.object` permission and does not need it.
- `src/modules/zammad/tests/harness.ts` — Shared setup for the Zammad integration tests. It starts a Zammad stub server for each test case, points the module at it through environment variables, registers the enabled modules, and tears everything down so any in-flight hand-over finishes before the database is wiped.
- `src/modules/zammad/tests/integration/customer-mapping.test.ts` — Integration tests for which Zammad customer a submitted ticket is attributed to. A guest is keyed by the typed address alone. An account is linked only under the "signed-in-sender rule": the sender is signed in, and the typed address is the account's verified address.
- `src/modules/zammad/tests/integration/dedup.test.ts` — Integration tests for the Zammad handover's de-duplication guarantee: one message yields one ticket, even when an attempt's outcome is unknown (timeout, 5xx, lost answer). Before creating anything, a retry first looks up the ticket by `request_ref`. The tests run against a stubbed Zammad and a real test database.
- `src/modules/zammad/tests/integration/erase-job.test.ts` — Integration tests for the Zammad erase job, exercised through its public entry points. A hard account deletion writes an erase-job row inside the erasure transaction. The leased sweep (`sweep:zammad-erasures`, the job the cron runs) then files Zammad's deletion task and follows it to `completed`. The tests cover every task state and the rule that only a verified address is ever looked up in Zammad.
- `src/modules/zammad/tests/integration/erase-race.test.ts` — Integration test suite for the "erasure race" in the Zammad hand-over: a user account is erased while its contact message is being sent to Zammad. The ticket and the customer Zammad created exist, but the row that would map them is gone, so the hand-over writes an erase job instead of a mapping. The tests check that the right Zammad data is cleaned up, and that nothing belonging to someone else is.
- `src/modules/zammad/tests/integration/export.test.ts` — Integration tests for Zammad's section of the account personal-data export (GDPR Art. 15). They check what the section contains (customer, tickets, all articles including internal notes, files the customer sent), what it must leave out (staff author identity, staff attachments, other people's tickets), and that any failure to read Zammad rejects the whole export rather than returning a partial one.
- `src/modules/zammad/tests/integration/fallback.test.ts` — Integration tests for the Zammad hand-over fallback. When Zammad refuses a contact message, the message waits and is retried with backoff. On the last retry (`NODE_OUTBOX_MAX_ATTEMPTS` is set to `2` in these tests) it falls back to "basic mode": a to-do task, a link-only mail, and a content-free tombstone row. The tests check that nothing is lost before that point and that no private content leaks afterwards.
- `src/modules/zammad/tests/integration/handover.test.ts` — Integration test for the Zammad hand-over of contact-form submissions, exercised through public entry points (the `POST /tasks` route, the tasks module's submit service, the sweep job and the sweep service). It checks that with Zammad enabled a submission is answered with `202` and filed as a ticket, that spam stays local, and that with the module inert (no `NODE_ZAMMAD_URL`) the app falls back to the basic to-do plus mail flow.
- `src/modules/zammad/tests/integration/personal-data.test.ts` — Integration tests for how the Zammad module handles personal data. They check two things through the real service entry points. The account export lists what the module holds about a person. A hard user delete removes that data as part of the erasure transaction.
- `src/modules/zammad/tests/integration/profile-sync.test.ts` — Integration tests for the Zammad module's profile sync. When a user's email changes, the mapped Zammad customer receives the current address and nothing else. There is one pending sync row per account, and a refusal that Zammad would repeat forever is logged and dropped. The tests run against a stubbed Zammad server and a real test database.
- `src/modules/zammad/tests/integration/replay.test.ts` — Integration tests for the replay of Zammad erasures, the recovery path used after Zammad alone is restored from a dump. Erase jobs completed since the dump go back to pending, and the same worker files the privacy tasks again. A customer the restored Zammad doesn't hold counts as done, and a restoration-log audit row is written.
- `src/modules/zammad/tests/integration/retention.test.ts` — Integration tests for the `reap:zammad-retention` daily job. They check which Zammad tickets and customers the job files privacy-deletion tasks for, and which it leaves alone. The tests run the job through the declared `zammadJobs` entry against a stubbed Zammad.
- `src/modules/zammad/tests/integration/setup.test.ts` — Integration tests for `zammadService.setupTicketFields`, the `zammad:setup` routine. They run it against a stubbed Zammad that starts with no fields and check the following: ticket-field creation and update, when the migration is sent, the last-contact setting, and the integration role's group permissions.
- `src/modules/zammad/tests/integration/spam-routing.test.ts` — Integration test suite for how suspected spam is routed when Zammad integration is enabled. An email-check catch (disposable address) is filed in Zammad already closed, tagged `suspected-spam`, with notifications suppressed, and creates no local to-do. A honeypot catch stays local as a closed spam to-do, as in basic mode. Per the module doc, both reach the visitor as an ordinary `202`.
- `src/modules/zammad/tests/real-zammad/adapter.contract.test.ts` — Contract test suite that runs the Zammad adapter against a real, booted Zammad instance. The sibling `../integration/*` tests use a stub that models assumed Zammad behavior. This file covers only the questions a real server can answer, such as whether custom fields are kept, whether the `request_ref` condition search works, how `customer_id: "guess:<email>"` behaves, and whether notification suppression works. It needs the three `NODE_TEST_ZAMMAD_*` variables from `./support.ts` and is run with `npm run test:zammad`.
- `src/modules/zammad/tests/real-zammad/gdpr.test.ts` — Integration tests of the Zammad module's GDPR behaviour against a real, booted Zammad instance. They cover the export of a person's copy (Art. 15) and the retention pass (Art. 5(1)(e)). They also check the fact the retention rule depends on: `last_contact_at` moves on a customer's message but not on an internal note. See `docs/modules/zammad.md#retention`.
- `src/modules/zammad/tests/real-zammad/journeys.test.ts` — End-to-end journey tests for the Zammad module run against a **real** Zammad instance. The app, database and module run in-process, and only Zammad is real. The stub used by the integration suites cannot show whether Zammad keeps what the module sends or truly deletes what it is asked to delete, so this file covers that. Journeys: `POST /tasks` hand-over, a signed-in sender, an email-check catch (filed closed and tagged), and the hard delete of an account followed through Zammad's Data Privacy task.
- `src/modules/zammad/tests/real-zammad/support.ts` — Shared helpers for the three real-Zammad test suites (adapter contract, GDPR, journeys). It locates the booted Zammad instance, provides a typed wrapper for calls only the suites make (admin setup, articles with file attachments, a watching agent's online notifications), and configures the environment so the module points at that instance.
- `src/modules/zammad/tests/unit/config.test.ts` — Unit tests for the Zammad module's settings boot check. They verify that the integration is inert when no URL is configured, that a URL requires the API token and group, that the URL must be valid, and that the defaults and normalisation are correct.

---
[[target-repo_INDEX|← target-repo index]]
