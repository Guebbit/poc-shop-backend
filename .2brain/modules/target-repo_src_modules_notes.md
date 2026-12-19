---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: src/modules/notes/
files: 54
updated: 2026-12-19T12:55:55.826223+00:00
---

# src/modules/notes/

## Purpose

The `notes` module is a small, complete reference domain: notes are owned items with a draft, published and archived life. It is meant to be copied as the template when starting a new domain, and it anchors the core tests. Per its manifest it is intended to stay standalone: it depends on no module, and no module depends on it. The manifest notes that nothing enforces this.

## Key parts

- **Manifest and contract**
  - `module.ts` and `module.yaml` declare what the module contributes: routes, config, rate limits, webhook events, sitemap, personal data and so on.
  - `openapi.yaml` is the HTTP contract.
  - The `asyncapi.*.yaml` fragments declare the domain events and the `note.published` webhook. They are merged into the shared contracts only while the module exists.
  - `probes.ts` and `frontend-links.yaml` add API-client probes and named frontend links.
- **HTTP layer**
  - `routes.ts` is the route table. The one public route (`GET /notes/:id`) sits above `router.use(getAuth, isAuth)`, and every route below that call needs a signed-in user.
  - `controllers/` holds thin controllers: create, read-one, search (as `GET /notes` and `POST /notes/search`), update (`PUT`/`PATCH`), delete, the lifecycle doors (`publish`, `archive`, `unarchive`) and cover upload. Several are built from shared factories. `delete-note.ts` is hand-written because the module has no soft-delete tier.
  - `presenter.ts` and `services/present.ts` convert stored documents to the contract's `Note` shape, including the per-caller `actions`.
- **Domain rules**
  - `domain/lifecycle.ts` holds the pure, I/O-free status lifecycle: allowed transitions, caller actions, when to stamp `publishedAt`, and a body-length check. `domain/index.ts` re-exports it.
- **Services**
  - `services/index.ts` assembles the single `noteService`.
  - `crud.ts` handles create, read, search, update and delete. Row access comes from `accessibleFilterFor` compiled into the query.
  - `transition.ts` handles status changes with a conditional write, so only one of two racing requests wins.
  - `cover.ts` handles cover upload. `actions.ts` computes what the caller may do to each note.
  - `personal-data.ts` supplies the `collect` and `erase` hooks.
- **Persistence**
  - `model.ts` is the Mongoose schema and document type.
  - `repository.ts` is the only data-access layer and is called only by the services. `factories.ts` builds test and seed fixtures and is deliberately kept out of the barrel.
- **Authorization, audit and analytics**
  - `authorization.yaml` and `authorization-roles.yaml` define the permission rules and the role grants.
  - `rules.yaml` is the source of truth for audit-action and analytics-event names. `rules.schema.ts` describes it, and `npm run regenerate` generates the typed names from it.
  - `audit.ts` and `analytics.ts` register those names in the app-wide unions.
- **Operational concerns**
  - `config.ts` holds the typed env settings (the max note body length).
  - `events.ts` names the `note.published` event.
  - `metrics.ts` has a note-created counter.
  - `rate-limits.ts` caps note creation per account.
  - `sitemap.ts` lists published notes.
- `index.ts` is the public barrel. It is the only surface sibling modules may import from.

## How it connects

- `src/infrastructure/` and shared code under `src/`: the module builds on shared factories for controllers and repositories, plus the rate-limiter builder, the metrics registry, and the audit and analytics ports. It registers its names into their app-wide types.
- `scripts/contracts/`: the contract fragments and `probes.ts` feed its bundlers. The `probes.ts` header says `client-collections-bundle.ts` defines what a probe is.
- `npm run regenerate`: it merges `authorization-roles.yaml` into `shared/rules/authorization-roles.generated.yaml` and generates the typed names from `rules.yaml`.
- `docs/understand/`: it is referenced for background, such as `authorization-model.md` and `request-flow.md`.
- `src/modules/account/` and `src/modules/locales/`: no import link is described. The manifest's `personalData` hooks let `account` and `users` call export and erase without importing `notes`. Translations and locales are declared on the manifest.
- `src/modules/tasks/` and `scenarios/`: the evidence here doesn't describe a specific relationship.

## Where to start

- `module.ts`: the manifest shows everything the module contributes.
- `routes.ts`, then a controller and `services/crud.ts` or `services/transition.ts`: they show the request flow from route to controller to service to repository.

## Connected modules
```mermaid
flowchart LR
    m_src_modules_notes["src/modules/notes/"]
    m_docs_understand["docs/understand/<br/>88 files"]
    m_scenarios["scenarios/<br/>58 files"]
    m_scripts_contracts["scripts/contracts/<br/>47 files"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>168 files"]
    m_src_modules_account["src/modules/account/<br/>220 files"]
    m_src_modules_locales["src/modules/locales/<br/>57 files"]
    m_src_modules_tasks["src/modules/tasks/<br/>69 files"]
    m_src_modules_notes --- m_docs_understand
    m_src_modules_notes --- m_scenarios
    m_src_modules_notes --- m_scripts_contracts
    m_src_modules_notes --- m_src
    m_src_modules_notes --- m_src_infrastructure
    m_src_modules_notes --- m_src_modules_account
    m_src_modules_notes --- m_src_modules_locales
    m_src_modules_notes --- m_src_modules_tasks
    style m_src_modules_notes stroke-width:3px
```

[[target-repo_ROOT|/ (repository root)]] · [[target-repo_docs_understand|docs/understand/]] · [[target-repo_scenarios|scenarios/]] · [[target-repo_scripts_contracts|scripts/contracts/]] · [[target-repo_src|src/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules_account|src/modules/account/]] · [[target-repo_src_modules_locales|src/modules/locales/]] · [[target-repo_src_modules_tasks|src/modules/tasks/]]

## Files
- `src/modules/notes/analytics.ts` — Declares the analytics event names the `notes` module fires and registers them in the analytics port's app-wide event-name union. Per its header, the module currently fires one event, `note_published`, when a publish lands. The file can be deleted if the module reports nothing to analytics (along with the `emitAnalyticsEvent` call).
- `src/modules/notes/asyncapi.domain-events.yaml` — An AsyncAPI fragment (not a full document) declaring the domain events the note module emits. Per its header comment, it is merged into the `domain-events` section of the shared domain-events contract and is backend-only.
- `src/modules/notes/asyncapi.webhooks.yaml` — AsyncAPI fragment declaring the notes module's single outbound webhook, `note.published`. It is not a standalone document. The bundler merges it into the `webhooks` section only while the notes module exists, and the webhook events listing includes the event only while the module is registered. Removing the module removes its events from the contract.
- `src/modules/notes/audit.ts` — Declares the audit actions the `notes` module emits. It exposes the action vocabulary generated from `rules.yaml` and registers it into the app-wide `AuditActionMap` type, so the global audit action union grows only when this module is enabled. The audited operations are create, update, status change, delete and cover change of a note.
- `src/modules/notes/authorization-roles.yaml` — Declares which permission groups each role holds from the notes module. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. The file header points to `docs/understand/authorization-model.md` for background.
- `src/modules/notes/authorization.yaml` — Declares the permission rules and role-assignable rule sets for the `notes` module. It defines what actions exist on the `Note` subject and bundles them into named sets that roles can grant. The header comment says the rules and sets are removed along with the module if this file is deleted.
- `src/modules/notes/config.ts` — Declares the notes module's environment variables in one place, typed and validated at boot. Per the file's header, no other file reads `process.env`. The only setting here is the maximum length of a note body.
- `src/modules/notes/controllers/delete-note.ts` — Express controller for `DELETE /notes/:id`. It permanently removes a note. The file is hand-written rather than built from the shared delete factory. That factory serves the soft/hard delete triplet, and the notes module has no soft-delete tier.
- `src/modules/notes/controllers/get-note.ts` — Defines the read-one controller for `GET /notes/:id`. It is a single call to the shared item-controller factory, which handles the 404 response. An unknown id and a malformed one get the same answer. The route sits above the auth gate because a published note is open to anyone.
- `src/modules/notes/controllers/get-notes.ts` — Controller for the notes search. A single search is exposed in two spellings: `GET /notes` (query string) and `POST /notes/search` (JSON body). The file is thin wiring: it builds the request schema and delegates the search to `noteService`, using the shared search-controller factory.
- `src/modules/notes/controllers/post-note-event.ts` — Defines the three lifecycle "action door" controllers for notes: `POST /notes/:id/publish`, `/archive` and `/unarchive`. The controllers do no business logic. They validate the id, call the matching service function and send the response. The rules themselves live in the note service. The three doors differ only in which service function they call, so one factory builds them all.
- `src/modules/notes/controllers/post-note.ts` — Express controller for `POST /notes`. It validates the request body, asks the note service to create a draft owned by the caller, and replies `201 Created` with a `Location` header. It is the "create controller" instance of the standard request-flow pattern (see `docs/understand/request-flow.md#what-each-layer-does`).
- `src/modules/notes/controllers/put-note-cover.ts` — Express controller for `PUT /notes/:id/cover`. It reads the image that the upload middleware left on the request and passes it to the note service to replace the note's cover. It is the module's upload controller example. The file's header says to delete it, along with `src/modules/notes/services/cover.ts`, the route and the contract path, if the module has no upload.
- `src/modules/notes/controllers/update-note.ts` — Defines the HTTP controllers for `PUT /notes/:id` (replace) and `PATCH /notes/:id` (merge). Both are built by the shared update factory. The factory owns the id check, `If-Match` handling and the `ETag`. This file supplies only the notes-specific parts: two body schemas and the service call.
- `src/modules/notes/domain/index.ts` — Barrel file for the notes module's domain layer. The layer holds pure rules only. Lint guarantees it is free of Express, Mongoose and every tier. This file re-exports the public surface of `./lifecycle`: the status lifecycle and the two small facts that hang off it. Consumers import from `domain` and not from the internal file.
- `src/modules/notes/domain/lifecycle.ts` — Defines the note lifecycle (draft, published, archived) as pure, I/O-free domain rules. It declares the event table, builds a checked lifecycle from it, and exposes small questions about it. These cover which transitions are allowed, which actions a caller may take, and two related facts: when to stamp `publishedAt` and whether a body fits a length limit.
- `src/modules/notes/events.ts` — Declares the domain event names the notes module emits. Currently this is just `note.published`. The name is defined in one place so other code can reference it as a typed constant instead of a string literal. The events themselves are specified in `./asyncapi.domain-events.yaml`. The file's header says `note.published` also becomes a public webhook through `module.ts`'s `publicEvents`.
- `src/modules/notes/factories.ts` — Test and seed fixture builder for the notes module. It produces a single draft note with every field defaulted, so callers only specify what matters to their case. It is reachable at `@modules/notes/factories` and deliberately not exported from the module barrel, because it writes past the rules a service enforces.
- `src/modules/notes/frontend-links.yaml` — Declares named frontend links for the notes module. It maps a symbolic link name to a frontend route template, so other code can refer to pages by name instead of hardcoding paths.
- `src/modules/notes/index.ts` — Public barrel of the `notes` module. It is the only surface sibling modules may import from. It re-exports the note service, its domain rules, the publish event and the model's types.
- `src/modules/notes/metrics.ts` — Declares the Prometheus counters owned by the notes module and registers them on the shared metrics registry. It currently holds one counter, which tracks how many notes have been created. The file header calls this "the one number that says whether anyone is using the module at all."
- `src/modules/notes/model.ts` — Defines the Mongoose schema, model and TypeScript document type for a note (owner, status, optional cover images) in a single `Note` collection. It also provides the serialization transform shared by the repository and presenter, and the validation rules for the one translatable field.
- `src/modules/notes/module.ts` — Declares the `notes` module's manifest: the single default export that tells the application everything this module contributes (routes, config, rate limits, webhook events, sitemap, image writeback, translations, personal data, locales). Notes are small owned items with a draft, published, archived life. The module is meant to be copied as a template for new domains and anchors the core tests. It is intended to stay standalone: it depends on no module, and no module depends on it. Nothing enforces this.
- `src/modules/notes/module.yaml` — Module manifest for the `notes` domain. It describes a small note entity with a draft, published, and archived life. It is meant as the template to copy when starting a new domain, and it anchors the core tests. The `summary` says it should stay standalone, with no dependency in either direction, and should not change shape lightly.
- `src/modules/notes/openapi.yaml` — The OpenAPI 3.1 contract for the `notes` module (version `0.1.0`). It declares the module's tag, error codes, account-export section and HTTP paths. The module is described as the small, complete reference domain to copy when starting a new one. It is the anchor of the core tests and stays standalone: it depends on no module, and no module depends on it.
- `src/modules/notes/presenter.ts` — Converts stored note data into the wire shape that `openapi.yaml` declares, so every read and write returns the same `Note`. The one field a document can't supply is `actions`. The caller's service decides it and passes it in, and this file never computes it.
- `src/modules/notes/probes.ts` — Declares the notes module's probe collection: requests that the module's API contract cannot describe, which the generated API client collection runs as probes. Per the file's header, `scripts/contracts/client-collections-bundle.ts` owns the definition of a probe, and the file can be deleted once every refusal the module has is reachable from its contract. The header also points to `scripts/contracts/fragments.ts` for background on what a fragment contains.
- `src/modules/notes/rate-limits.ts` — Defines the notes module's rate-limit budgets as data and turns them into Express middleware. The module has one budget, a per-account cap on note creation. The shared `buildRateLimiter` that every module uses does the middleware construction.
- `src/modules/notes/repository.ts` — The notes module's single data-access layer. It builds the shared CRUD and search repository for the note Mongoose model with `createRepository`, then adds the operations only notes need: scoped lookup, per-user erasure, a conditional status move, translation and image writebacks, and sitemap queries. Nothing outside the module imports it directly. The services are the only callers.
- `src/modules/notes/routes.ts` — The Express route table for the notes module. It exports a single `router` that wires each note endpoint to its middleware chain and controller. Access control depends on position: the one public route sits above a single `router.use(getAuth, isAuth)`, and every route below that call requires a signed-in user.
- `src/modules/notes/rules.schema.ts` — Defines the schema of the notes module's `rules.yaml` and the spec for what `npm run regenerate` writes from it. `rules.yaml` holds the module's audit and analytics names as data, which the PHP twin copies. This file declares the two lists ("the note's two lists") and how they become generated TypeScript.
- `src/modules/notes/rules.yaml` — Declares the note module's audit-action and analytics-event names, each with a description. It is the source of truth for these strings. They are not read at runtime. `npm run regenerate` generates a TypeScript file from this YAML, and those strings type the app-wide `AuditActionMap` and `AnalyticsEventMap` unions. A list loaded at runtime would widen to `string`, so the names are generated at build time instead.
- `src/modules/notes/services/actions.ts` — Computes, per note row, what the caller may do to it (`NoteActions`), so clients don't re-derive permissions themselves. It asks the kernel which of the `update`/`delete` keys (as stated in `authorization.yaml`, own rows or all) the caller holds on each row, then lets the domain layer add the note lifecycle's moves.
- `src/modules/notes/services/cover.ts` — Implements the "set cover image" capability for notes. It applies the image fields produced by the upload middleware to a note, hands a still-pending image to the digest pipeline, deletes the cover it replaced, and records an audit entry. The module header marks it as deletable if the module has no upload (along with the controller, route, contract path and manifest entry).
- `src/modules/notes/services/crud.ts` — The notes service's create, read, search, update and delete operations. Controllers and sibling modules call it. It applies domain rules, talks to the repository, and records audit entries and metrics. Row-level access is not checked by hand. The caller's keys are compiled into the query by `accessibleFilterFor`, so a row the caller may not touch is treated as not found. Status changes are not handled here; they belong to `./transition.ts`.
- `src/modules/notes/services/index.ts` — The notes module's service-layer entry point. It gathers the operations that live in separate files (CRUD, cover, status transitions) into one `noteService` object. Controllers and the module barrel use that object as the single way into the service layer.
- `src/modules/notes/services/personal-data.ts` — Implements the notes module's personal-data hooks: exporting everything an account owns (`collect`) and erasing it (`erase`). The module declares these on its manifest as `personalData`, so `account` and `users` can call them without importing the notes module. Here the data is the user's notes and their cover images.
- `src/modules/notes/services/present.ts` — Turns a stored note document into the contract's `Note` wire shape. It offers two presentations: one for a signed-in caller, with the actions that caller may perform on the note, and one for the public read, where every action is false. It queries no other module.
- `src/modules/notes/services/transition.ts` — Implements the note lifecycle "action doors": moving a note between `draft`, `published` and `archived`, with one service function per event (`publish`, `archive`, `unarchive`). Each door decides with the domain rules, enforces with a conditional write so only one of two racing requests wins, and runs side effects only for the winner. The file is a template for modules with a lifecycle beyond create, edit and delete.
- `src/modules/notes/sitemap.ts` — Defines the sitemap source for the notes module: the notes a search engine may find. Only published notes are listed, each at its public page. Drafts and archived notes have no public page, so they are excluded.
- `src/modules/notes/tests/contract/api.contract.test.ts` — Contract tests for every `/notes` route over HTTP, judged against `openapi.yaml`. The suite checks that each declared response is actually reached. It covers one open read (a published note is readable by anyone) and signed-in routes narrowed by who is asking. Someone else's note gives 404, never 403, so an id reveals nothing about ownership. Behavioural rules belong to the integration suite.
- `src/modules/notes/tests/factories.ts` — Test helpers that persist and read back notes through the real note repository (the test database). The pure builder, `makeNote`, lives in `src/modules/notes/factories.ts`, which the demo seed is built from. This file only adds the database-touching layer on top of it.
- `src/modules/notes/tests/integration/capabilities.test.ts` — Integration tests that prove the notes module's optional capabilities one at a time: the cover image (`setCover`), personal-data export and erasure, and the writes the `locales` (translation) port makes on the notes collection. It runs against a real test database, with the image store and audit port mocked.
- `src/modules/notes/tests/integration/service.test.ts` — Integration tests for `noteService` running against a real test database. They cover ownership-scoped reads and searches (own, any, or nothing), status lifecycle enforcement on write, one-time stamping of `publishedAt`, exactly-once announcement of a publish, and a body-length ceiling taken from the environment.
- `src/modules/notes/tests/integration/sitemap.test.ts` — Integration tests for `notesSitemapSource`, the notes module's contribution to the sitemap. They check that only published notes are listed, each at its public page path, and that paging is stable. The sitemap's own behavior is tested elsewhere; this file covers only the notes source.
- `src/modules/notes/tests/integration/translations.test.ts` — Integration tests that exercise the notes module's translatable `title` end to end through the `/locales` API. They cover the following:
- `src/modules/notes/tests/spec-world.ts` — Declares what the `notes` module contributes to the shared "spec world" used by the sweeps. It seeds a stored note so that translation paths naming an entity of kind `note` resolve to a real row. `note` is the translatable entity every checkout keeps, so this works whichever shop modules are deployed.
- `src/modules/notes/tests/unit/analytics.test.ts` — Unit test that pins the notes module's analytics event vocabulary string by string. The constant's name can be refactored freely, but the emitted string values are what Umami keys its series on, so they must not change by accident.
- `src/modules/notes/tests/unit/domain.test.ts` — Database-free unit tests for the notes module's lifecycle rules: which events each `NoteStatus` permits, what status results from each event, when `publishedAt` gets stamped, and the body-length ceiling. It pins the domain's behavior so rule changes surface as test failures.
- `src/modules/notes/tests/unit/lifecycle.property.test.ts` — Property-based tests (fast-check) for the note lifecycle in `src/modules/notes/domain/lifecycle.ts`. The lifecycle's event table is private, so the tests check only what callers see, through `canApply` and `noteActionsFor`. They pin invariants that clients rely on: an offered event is always legal, no event leaves the note in the same status, and a caller who can't edit is offered nothing.
- `src/modules/notes/tests/unit/manifest.test.ts` — Unit tests for the notes module manifest (the default export of `module.ts`). They check what the manifest exposes to the application: its name and mount path, the public webhook event projection, translatable fields, image targets, personal-data declarations, and the rate-limit list. The file's header says these are the pieces that `account` and `users` call without importing the notes module.
- `src/modules/notes/tests/unit/routes.test.ts` — Unit tests that pin the note router's route table. Everything below `router.use(getAuth, isAuth)` in `routes.ts` is signed-in purely by position, and a route typed in the wrong half looks fine either way. These tests therefore assert the exact endpoints, their order, and the guards on each one.
- `src/modules/notes/tests/unit/schema-contract.test.ts` — Unit test that pins down the contract of the note Mongoose schema (`noteSchema`): which fields are required, how `status` is constrained and defaulted, that `publishedAt` has no default, which compound index exists, and that timestamps are enabled. It inspects the schema definition only, with no database involved.
- `src/modules/notes/title-rule.ts` — Defines the note title validation rule in one place, so every entry point that accepts a title applies the same constraint. Per its doc comment, the two entry points are the owner's own door and the generic translator's door. The rule takes the contract's bounds for `PATCH` and trims the value first. A whitespace-only title such as `"   "` fails as a field-level 422 and never reaches the column as a blank value.

---
[[target-repo_INDEX|← target-repo index]]
