---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: src/
files: 46
updated: 2026-12-19T12:54:01.744169+00:00
---

# src/

## Purpose

`src/` is the application's composition root and shared foundation. It builds the Express app, the web and worker processes, and the boot sequence they share. It also holds the kernel (authorization, auth ports, events, outbox, module registry) and a few dependency-free domain primitives (money, time, lifecycle, postal address). It names no specific domain. Domain behavior lives in `src/modules/*`, which plug in through typed manifests.

## Key parts

- **Entry points**
  - `main.ts` is the default process entry. It enforces the startup order so OpenTelemetry can patch libraries before they load.
  - `serve.ts` calls `createApp()`, registers signal handlers and calls `start()`.
  - `app.ts` exports `createApp()`, which registers modules and mounts middleware and routes.
  - `app/worker-process.ts` defines the worker process.
- **Shared boot (`app/`)**
  - `process-boot.ts` is the startup and shutdown sequence shared by web and worker.
  - `boot-rendering.ts` sets up translations, mail templates and copy overrides.
  - `config.ts` assembles every config slice for boot-time validation.
  - `development-doubles.ts` loads `scenarios/` doubles at runtime, only when `NODE_ENV=development`.
- **HTTP layer (`app/`)**
  - `security.ts`, `request-context.ts`, `telemetry.ts` and `static-assets.ts` install middleware in a deliberate order.
  - `routes.ts` mounts each enabled module's router and adds the cache policy, 405 handling and 404 catch-all.
  - `system-routes.ts`, `config-routes.ts` and `security-txt.ts` serve the ping, health probes, `/config` and `/.well-known/security.txt`.
  - `error-handling.ts` handles request-level and process-level failures.
  - `globals.d.ts` adds the Express `Request` fields that middleware attaches.
- **Jobs and workers**
  - `app/jobs.ts` declares the scheduled jobs that belong to no module.
  - `app/workers.ts` registers queue consumers, collecting module-owned ones from manifests.
- **Module registry**
  - `modules.ts` is the generated list of enabled modules, produced by `npm run regenerate`.
  - `kernel/registry.ts` defines the manifest types.
  - `kernel/module-config.ts` validates all config slices in one pass.
- **Kernel: auth and permissions**
  - `kernel/permissions.ts` loads the shared YAML permission model.
  - `kernel/ability.ts` builds a per-request CASL `Ability`.
  - `kernel/access/query.ts` compiles rules into Mongo filters.
  - `kernel/authentication.ts` holds the auth resolver ports.
  - `kernel/middlewares/authorizations.ts` provides the guards.
  - Smaller files: `kernel/cookies.ts`, `kernel/access/tenant.ts`, `kernel/staff-read.ts`, `kernel/middlewares/locale-preview.ts`.
- **Kernel: events and ports**
  - `kernel/events.ts` is the in-process event bus, with no durability.
  - `kernel/outbox.ts` is the durable transactional outbox.
  - `kernel/translation.ts` is the translation port.
  - `kernel/config.ts` holds step-up auth and outbox policy.
- **Domain primitives (`domain-primitives/`)**
  - `money.ts` provides branded integer minor-unit money.
  - `time.ts` provides duration constants and calendar helpers.
  - `lifecycle.ts` defines lifecycles as event tables.
  - `postal-address.ts` lists the address fields that are encrypted personal data.

## How it connects

- **`src/modules/*`**: `modules.ts` and `kernel/registry.ts` give the app tier access to every module's manifest. Kernel and infrastructure code can still reach module behavior without importing `src/modules/*`. Ports such as `AuthResolver` and the translation port are implemented by modules (for example, sign-in and `locales`) and registered at boot. `routes.ts`, `config-routes.ts` and `workers.ts` stay generic by iterating manifests. The `locales` module's `onRegistered` hook installs the overlay reader that `boot-rendering.ts` relies on.
- **`src/infrastructure/`**: Infrastructure supplies the handlers (rate limiting, queue, stores). `app/security.ts` and `process-boot.ts` decide which are installed and in what order. The kernel must not name an adapter, so adapter-specific config slices are passed in from the app tier as `appSlices`.
- **`scenarios/`**: Reached only through the runtime `import()` in `app/development-doubles.ts`, because the production image has no `scenarios/` directory. A dependency rule (`src-cannot-reach-scenarios`) forbids static imports.
- **`scripts/`, `scripts/contracts/`, `docs/understand/` and the repo root**: Linked in the dependency graph. The shared YAML under `shared/` is also read by the PHP twin. `npm run regenerate` regenerates `modules.ts`.

## Where to start

- `src/main.ts`, then `src/serve.ts`, for startup order and how the app is started and stopped.
- `src/app.ts`, together with `src/app/process-boot.ts`, to see how modules, middleware and routes are assembled and what the web and worker processes share.

## Connected modules
```mermaid
flowchart LR
    m_src["src/"]
    m_docs_understand["docs/understand/<br/>88 files"]
    m_scenarios["scenarios/<br/>58 files"]
    m_scripts["scripts/<br/>129 files"]
    m_scripts_contracts["scripts/contracts/<br/>47 files"]
    m_src_infrastructure["src/infrastructure/<br/>168 files"]
    m_src_modules["src/modules/<br/>301 files"]
    m_src_modules_account["src/modules/account/<br/>220 files"]
    m_src_modules_account_controllers["src/modules/account/controllers/<br/>44 files"]
    m_src_modules_cart["src/modules/cart/<br/>83 files"]
    m_src_modules_delivery["src/modules/delivery/<br/>102 files"]
    m_src_modules_inventory["src/modules/inventory/<br/>71 files"]
    m_src_modules_invoicing["src/modules/invoicing/<br/>60 files"]
    m_src_modules_locales["src/modules/locales/<br/>57 files"]
    m_src_modules_notes["src/modules/notes/<br/>54 files"]
    m_src_modules_notifications["src/modules/notifications/<br/>41 files"]
    m_src --- m_docs_understand
    m_src --- m_scenarios
    m_src --- m_scripts
    m_src --- m_scripts_contracts
    m_src --- m_src_infrastructure
    m_src --- m_src_modules
    m_src --- m_src_modules_account
    m_src --- m_src_modules_account_controllers
    m_src --- m_src_modules_cart
    m_src --- m_src_modules_delivery
    m_src --- m_src_modules_inventory
    m_src --- m_src_modules_invoicing
    m_src --- m_src_modules_locales
    m_src --- m_src_modules_notes
    m_src --- m_src_modules_notifications
    style m_src stroke-width:3px
```

[[target-repo_ROOT|/ (repository root)]] · [[target-repo_docs_understand|docs/understand/]] · [[target-repo_scenarios|scenarios/]] · [[target-repo_scripts|scripts/]] · [[target-repo_scripts_contracts|scripts/contracts/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules|src/modules/]] · [[target-repo_src_modules_account|src/modules/account/]] · [[target-repo_src_modules_account_controllers|src/modules/account/controllers/]] · [[target-repo_src_modules_cart|src/modules/cart/]] · [[target-repo_src_modules_delivery|src/modules/delivery/]] · [[target-repo_src_modules_inventory|src/modules/inventory/]] · [[target-repo_src_modules_invoicing|src/modules/invoicing/]] · [[target-repo_src_modules_locales|src/modules/locales/]] · [[target-repo_src_modules_notes|src/modules/notes/]] · … and 10 more

## Files
- `src/app.ts` — Exports `createApp()`, which builds one Express application. It registers the enabled modules, mounts the full middleware stack and routes, and returns a start/stop lifecycle. Importing the file does nothing. Calling `createApp()` is what registers modules and mounts middleware. The file also makes sure `.env` is loaded and OpenTelemetry starts before the code it instruments is imported.
- `src/app/boot-rendering.ts` — Boots the layer that turns keys into human-readable text: translation files, mail templates, and admin-edited copy overrides. The web app and every scheduled job call it, so a mail reads the same wherever it is built. It must run after `registerModules` (on a tier with the `locales` module, that module's `onRegistered` installs the overlay reader) and after the database connects, because the overlay is read from the database.
- `src/app/config-routes.ts` — Defines the public `GET /config` endpoint: the single answer a client reads before it has a session. It returns the support email (`NODE_SUPPORT_EMAIL`) plus one member from each enabled module that has pre-sign-in data (e.g. `operator`). It lives here rather than in a module because the composed answer has no single owner. Each module supplies its own part and this file merges them without naming any. With no modules enabled, it still works and returns `supportEmail` alone.
- `src/app/config.ts` — Defines the app tier's own configuration (HTTP server bounds, trust-proxy hops, security contact fields) and assembles the single list of every config slice a boot validates. Infrastructure, kernel, app and per-module slices are judged together, so a bad environment is refused at boot, whichever entry point starts the process.
- `src/app/development-doubles.ts` — Provides the single runtime entry point from `src/` into `scenarios/`. When a process boots with `NODE_ENV=development`, it loads the development doubles at boot, which replaces a per-script `--import`. It uses a runtime `import()` because the production image has no `scenarios/` directory. A static import would break the build and the `src-cannot-reach-scenarios` dependency rule.
- `src/app/error-handling.ts` — Decides what happens to a failure nobody else handled, at two levels: inside a request (the global Express error handler) and outside one (process-level `unhandledRejection` and `uncaughtException` handlers). It logs each failure once, and it never sends internal error text to the client.
- `src/app/jobs.ts` — Declares the scheduled jobs that belong to no module: the quarantine (upload) reaper, the orphaned-image sweep, and the outbox backstop sweep. Jobs owned by a module are declared on that module's manifest (`AppModule.jobs`) instead. See `docs/reference/ops.md#scheduled-jobs`.
- `src/app/process-boot.ts` — The startup and shutdown sequence shared by the web process and the worker process, so the two can't drift apart: a step added for one is a step the other gets. It connects the stores and queue, sets up rendering and validation messages, and provides the graceful stop. It does not bind queue consumers (the worker's own last step) or open a listener (each process does that itself).
- `src/app/request-context.ts` — Groups the per-request context that the rest of a request reads: the request ID and the access log and observability handle. It exists so that this setup is one unit that is mounted before the routes. The request ID middleware is the exception, because the access log and every audit entry record the ID, so `createApp` mounts it earlier.
- `src/app/routes.ts` — Installs all HTTP routes on the Express app. Modules mount themselves through their manifests (`basePath` plus router), so this file iterates `enabledModules` without knowing any domain names. It also sets the default cache policy, the 405 handling, and the final 404 catch-all.
- `src/app/security-txt.ts` — Builds the body of the served security.txt document (RFC 9116, exposed at the `/.well-known/security.txt` URL path) as a pure function over already-parsed settings. The route and the tests share this one source. Publishing is opt-in, so a fork never exposes the boilerplate author's contact. It also turns itself off once `Expires` has passed.
- `src/app/security.ts` — Groups the transport-level protections and body parsing for the Express app. Ordering matters here: `trust proxy` comes before the rate limiter, which keys buckets on `request.ip`. The rate limiter comes before the body parsers, so a throttled flood doesn't pay for parsing. The body parsers come before anything that reads `request.body`. The work is split into two installs so `src/app.ts` can serve static files between them. Infrastructure supplies the handlers. This file decides which ones the application installs and in what order.
- `src/app/static-assets.ts` — Installs Express static file serving for uploaded images and other public assets. It serves them from the app itself instead of a reverse proxy, so the test suite can cover the safety and caching guarantees.
- `src/app/system-routes.ts` — Defines the system-level Express routes that serve the process itself rather than a business domain: the root ping, the liveness and readiness probes, and the `/.well-known/security.txt` endpoint. It lives outside `src/modules` because these routes belong to no domain's business logic. `src/app/routes.ts` mounts its router at `/`.
- `src/app/telemetry.ts` — Installs Prometheus HTTP metrics on an Express app: per-request latency and an in-flight request gauge. It is meant to be mounted before the routes so the timer wraps the handler instead of running after it.
- `src/app/worker-process.ts` — Defines the worker process: it takes jobs off the broker (one copy per `worker` service) and runs the handlers for emails, image processing, webhook delivery and the like. The web process only publishes jobs. The worker also exposes a small HTTP listener for the container health check and the Prometheus scrape.
- `src/app/workers.ts` — Registers the queue consumers for the worker process (`src/worker.ts`, as named in the file header). It is the assembly point that decides which queues this build consumes: the email and image queues are named directly, and module-owned queues are collected from enabled modules' manifests via `resolveConsumers`, so adding a module's consumer needs no edit here. It also starts the durable-fallback job drain for the same role.
- `src/domain-primitives/lifecycle.ts` — Defines a module's lifecycle as a pure event table: named events, each with the statuses it may start from (`from`), the single status it lands on (`to`), and optionally which actors may trigger it. `defineLifecycle` validates the table and returns a small set of query functions. The event-based shape mirrors Solidus/Symfony Workflow and Google AIP-216's one-verb-per-transition. The table itself stays in TypeScript; the contract carries only the status enum and `actions` flags.
- `src/domain-primitives/money.ts` — Defines `Money`, a branded integer type holding an amount in a currency's minor units. It also defines the conversions and arithmetic around it. Arithmetic between the boundaries runs in integers, so totals stay exact and order-independent. Decimal strings are used only at the edges, where amounts are read in and written out. The currency exponent comes from an ISO 4217 table pinned in the file, not from the runtime's `Intl` data.
- `src/domain-primitives/postal-address.ts` — Defines the single canonical list of postal address fields that count as personal data and are encrypted at rest. It sits below every module tier so that orders, delivery, and the address book (which don't all depend on each other) can share one answer. It imports nothing.
- `src/domain-primitives/time.ts` — The single place where minute, hour and day durations are defined (in milliseconds and seconds), along with a small set of zone-aware calendar helpers. It sits below every tier, so `domain/` code can use it without importing a module. Retention windows, cooldowns, lifetimes and TTLs are written in terms of these constants (e.g. `7 * DAY_MS`, `days * DAY_SECONDS`).
- `src/globals.d.ts` — Ambient type augmentation for Express. It extends the `Request` interface in `express-serve-static-core` with the optional fields that middleware attaches (auth context, request id, locale, upload URLs, and so on). Every handler sees these fields without importing anything at the call site.
- `src/kernel/ability.ts` — Turns a resolved `Caller` into a CASL `Ability`, the object every authorization question is asked of. It is built per request from the rules the caller's role holds. CASL lets the same rules compile into a database query and pack for the browser. Rule keys come from `shared/authorization-keys.generated.yaml`, which the PHP twin reads byte-for-byte identically.
- `src/kernel/access/query.ts` — Compiles a caller's CASL rules into the MongoDB filter that restricts a read. The route guard and the query read the same rules through `@casl/mongoose`, so modules don't hand-write their own restriction fragments. When no rule matches, the result is a filter that matches nothing, not a missing filter. It is the kernel's one Mongo-specific file besides `src/kernel/outbox.ts`.
- `src/kernel/access/tenant.ts` — Defines the single pinned `_id` of the deployment's one site and acts as the only place callers import it from. It lives in its own file so `permissions.ts` and other modules can import it without creating a dependency cycle.
- `src/kernel/authentication.ts` — Declares the kernel's authentication ports and the registry that holds them. A sign-in module supplies an `AuthResolver` (session credential to user), and an optional credential module supplies a `CredentialResolver` (`sk_…` machine keys). Each registers its implementation at boot. The kernel only knows where a credential travels on the request, and the modules know what the credential is.
- `src/kernel/config.ts` — Defines the kernel-level configuration: the step-up (re-authentication) freshness windows that `requireFreshAuth` enforces, and the retry/retention policy for the transactional outbox. It lives in the kernel rather than a sign-in module because any module with a money or identity route mounts `requireFreshAuth`, and modules may not reach into a sibling's config.
- `src/kernel/cookies.ts` — Defines the session cookie's name and the helpers for reading it, plus the `Authorization: Bearer` parser. The session cookie is a sign-in module's own credential. It is also the SSE-only auth path in `src/kernel/middlewares/authorizations.ts`. Reading an arbitrary cookie is left to `src/infrastructure/http/cookies.ts`.
- `src/kernel/events.ts` — An in-process domain event bus. It lets two modules communicate when neither can import the other, which would otherwise break the acyclic import graph (`no-circular` in `.dependency-cruiser.cjs`). It is not a broker: it has no durability, retry or replay.
- `src/kernel/middlewares/authorizations.ts` — Express guards built on the credential resolver in `@kernel/authentication`. They populate the caller's identity on the request, reject unauthenticated or unauthorized callers, and gate sensitive actions on how recently the caller re-authenticated. Every rejection from the identity guards is audited or logged before the response is sent, so a denied request leaves a trail. Guards take an action and a subject, never a role name. Rules are declared in code beside the routes, and `assertDeclared` refuses a rule no module owns, so a typo in a mount fails at boot.
- `src/kernel/middlewares/locale-preview.ts` — Express middleware that lets staff preview a draft (switched-off) language's translated text. If the caller's first `Accept-Language` choice is a draft language and they are allowed to read drafts, the request is re-bound to that language. Everyone else keeps the live locale already chosen earlier, and no error is raised.
- `src/kernel/module-config.ts` — The boot-time configuration gate. It collects every config slice the application needs, from enabled modules and from the caller, and validates them in a single pass. A misconfigured deployment therefore reports every problem at once instead of one per restart. Slices that belong to no module, and that the kernel must not name because it must never name an adapter, are passed in by the caller as `appSlices`.
- `src/kernel/outbox.ts` — Implements the transactional outbox. A domain event is written in the same Mongo transaction as the state change it announces. A relay publishes it afterwards. The in-process bus (`./events`) has no durability, so this is the path for events that must not be lost.
- `src/kernel/permissions.ts` — Loads and validates the declared permission model from two shared YAML artefacts (`shared/authorization-keys.generated.yaml` and `shared/rules/authorization-roles.generated.yaml`), which the PHP twin also reads. It models the CanCan/Solidus layers: a **rule** (one action on one subject, id `<action>:<subject>`), a **set** (a named bundle of rules) and a **role** (a list of sets). Roles are data and permissions are code. A deployment cannot invent a rule, and `assertDeclared` enforces this. The files are read once at import, so a malformed file throws at boot instead of on a request.
- `src/kernel/registry.ts` — The module registry: it turns the typed module list in `src/modules.ts` (generated from the module folders via `npm run regenerate`) into a running application. A module is a typed manifest object that declares everything it needs the application to do for it. This file defines the types for those declarations. They let the app tier see every module while infrastructure and kernel code (which may not import `src/modules/*`) still reach module behavior.
- `src/kernel/staff-read.ts` — Records the audit entry `admin.<resource>.viewed` when staff read someone else's record. A customer reading their own data is not an event, so only callers holding the resource's staff read rule (`display:<Subject>` or `read:<Subject>`) are recorded, and not when the record is their own. It covers detail reads only, because a list would write one entry per page.
- `src/kernel/translation.ts` — Defines the kernel's translation port. It is the hook a read path uses to resolve user-authored content (a note's title, a page's description) into the caller's language. It also lets an owner's hard delete or erasure remove that entity's translation rows. The translation module registers an implementation at startup, the same way a sign-in module registers `AuthResolver` in `src/kernel/authentication.ts`. Decorators over `createRepository` can therefore depend on the port without importing `src/modules/*` and creating a cycle.
- `src/main.ts` — The default process entry point: one process runs one app. It is what `npm start`, `npm run dev`, `e2e:serve`, `debug`, `dev:docker` and the production image's CMD run. Its main job is to enforce a strict startup order so that OpenTelemetry can patch express, http and the models before they load.
- `src/modules.ts` — The single registry of which domain modules this build serves. It re-exports the generated module list and derives two helpers from it. Nothing in the file names a specific module. Adding or removing a module means adding or deleting a folder under `src/modules/` and running `npm run regenerate`.
- `src/serve.ts` — Executable entry point (`#!/usr/bin/env node`) that builds the app with `createApp()`, registers process signal handlers, and starts it listening. It is the one place that actually calls `start()`. `main.ts` imports this rather than `./app` directly when it wants the app built, serving, and gracefully closed on a signal.
- `src/types/auth-context.ts` — Type-only module defining who is making a request (`AuthContext`), what an authorization rule may safely read about them (`Caller`), and what a service learns about the request that carried them (`CallerContext`). It decouples controllers, middleware and the `@kernel` resolver port from Mongoose `UserDocument` internals. Functions that build a `CallerContext` from a live request (`callerContextOf`/`tenantCallerContextOf`) live in `src/infrastructure/http/request.ts`, not here.
- `src/types/index.ts` — The public type barrel (`@types`). It gives consumers a single import path for types that originate in three places: generated API models, generated AsyncAPI types, and hand-written auth and utility types. Consumers don't need to know which source a type comes from.
- `src/types/rate-limit-budget.ts` — Defines the `RateLimitBudget` interface: the pure data description of one rate-limit budget. Modules declare these on their manifest (`AppModule.rateLimits` in `@kernel/registry`), and `buildRateLimiter` (`@infrastructure/http/middlewares/rate-limit`) turns each one into an Express middleware. It lives in `src/types/` instead of beside `AppModule` because infrastructure must build limiters from this shape but may not import kernel. It may only import downward into `types`, which is erased at compile time.
- `src/types/same-members.ts` — Provides a single, reusable compile-time check that two unions name exactly the same members. It exists so that pairs of values that must not drift (for example, a list owned by the app tier and the contract's enum of the same values) can assert equality at type level, causing `tsc` to fail if a member is added on only one side.
- `src/types/server-image.ts` — Defines the types for the image portion of a write request as the server decides it, never as a client's body states it. Only the upload pipeline may set the image path, thumbnail path, and pending-image key, so this file lets request types swap out their client-supplied image fields for the server-decided ones.
- `src/worker.ts` — Entry point of the worker process. It is what `npm run dev:worker`, the `worker` compose service and the `worker` Deployment run. It uses the same image as `main.ts` with a different command. It boots the environment, tracing and development doubles in a fixed order, then builds the worker and starts consuming.

---
[[target-repo_INDEX|← target-repo index]]
