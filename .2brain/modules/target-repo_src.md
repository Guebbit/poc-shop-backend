---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: src/
files: 46
updated: 2026-12-14T16:55:54.545058+00:00
---

# src/

## Purpose

`src/` is the application's code root. It builds one Express app (or a worker process) from a generated list of enabled domain modules, and provides the kernel, shared primitives and boot machinery those modules run on. The domain logic itself lives in `src/modules/*`. The top level and `src/app/` only compose, order and start things, and they name no individual module.

## Key parts

- **Entry points**
  - `main.ts` is the default process entry. It enforces startup order so OpenTelemetry can patch express, http and the models before they load.
  - `serve.ts` builds the app with `createApp()`, registers signal handlers and calls `start()`.
  - `app.ts` exports `createApp()`, which registers modules, mounts middleware and routes, and returns the app with its `boot`/`start`/`stop` lifecycle. Importing it does nothing by itself.
  - `modules.ts` re-exports the generated module list and derives helpers from it.
- **`app/` (composition layer)**
  - HTTP stack: `security.ts` (trust proxy, rate limiter, body parsers, in a fixed order), `request-context.ts`, `telemetry.ts`, `static-assets.ts`, `routes.ts` (mounts each module's `basePath` and router, plus the 405 and 404 handling), `system-routes.ts` (ping, probes, security.txt), `config-routes.ts` (public `GET /config`) and `error-handling.ts`.
  - Process lifecycle: `process-boot.ts` holds the startup and shutdown sequence shared by web and worker. `worker-process.ts` and `workers.ts` define the worker and its queue consumers. `jobs.ts` declares the scheduled jobs that no module owns.
  - Boot-time setup: `config.ts` assembles every config slice for one-pass validation. `boot-rendering.ts` boots translations, mail templates and copy overrides. `development-doubles.ts` loads `scenarios/` doubles at runtime in development only.
- **`kernel/` (cross-module contracts)**
  - `registry.ts` defines the module manifest contract.
  - Authorization: `permissions.ts` (rules, sets and roles loaded from shared YAML), `ability.ts` (CASL ability per caller), `access/query.ts` (rules compiled to a MongoDB filter that fails closed), `access/tenant.ts`, and `middlewares/authorizations.ts` (guards, step-up auth).
  - Ports that modules fill in at boot: `authentication.ts` and `translation.ts`.
  - Events: `events.ts` is an in-process bus with no durability. `outbox.ts` is the durable transactional outbox.
  - Other kernel files: `module-config.ts` (config validation gate), `config.ts`, `cookies.ts`, `staff-read.ts` (audit of staff reads) and `middlewares/locale-preview.ts`.
- **`domain-primitives/`** holds pure, dependency-free building blocks: `money.ts` (integer minor-unit `Money`), `time.ts` (duration constants and zone-aware helpers), `lifecycle.ts` (event-table state machines) and `postal-address.ts` (canonical list of encrypted address fields).
- **`globals.d.ts`** augments Express `Request` with the fields middleware attaches (auth context, request id, locale and so on).

## How it connects

- **`src/modules/*`**: `app/routes.ts`, `app/workers.ts`, `app/jobs.ts` and `config.ts` consume each enabled module's manifest, through the contract in `kernel/registry.ts`, without importing module code by name. Modules in turn depend on the kernel and `domain-primitives`. The kernel ports (`authentication.ts`, `translation.ts`) and the event bus let modules cooperate without importing each other. Specific modules such as `locales` (installs the overlay reader that `boot-rendering.ts` needs) and `account`/`users` (sign-in) plug in through these hooks.
- **`src/infrastructure/`**: supplies the handlers and stores (HTTP, database, queue, metrics) that `app/` wires up. `process-boot.ts` connects the stores and queue, and `security.ts` decides which infrastructure handlers are installed and in what order. The kernel itself aims to stay free of adapters, apart from `access/query.ts` and `outbox.ts`.
- **`scenarios/`**: reachable only through the runtime `import()` in `app/development-doubles.ts`, because the production image has no `scenarios/` directory. A dependency rule (`src-cannot-reach-scenarios`) forbids static imports.
- **Shared artefacts, scripts and docs**: the kernel reads `shared/*.generated.yaml` at the repository root, which the PHP twin also reads. The module list is regenerated with `npm run regenerate`. Operational details for jobs are in `docs/reference/ops.md`.

## Where to start

- `src/app.ts`: shows the whole composition in one place, covering module registration, middleware order, routes and lifecycle.
- `src/kernel/registry.ts`: defines what a module manifest can declare, which explains how everything else in `src/` stays module-agnostic.

## Connected modules
```mermaid
flowchart LR
    m_src["src/"]
    m_docs_understand["docs/understand/<br/>88 files"]
    m_scenarios["scenarios/<br/>57 files"]
    m_scripts["scripts/<br/>123 files"]
    m_scripts_contracts["scripts/contracts/<br/>47 files"]
    m_src_infrastructure["src/infrastructure/<br/>167 files"]
    m_src_modules["src/modules/<br/>267 files"]
    m_src_modules_account["src/modules/account/<br/>221 files"]
    m_src_modules_account_controllers["src/modules/account/controllers/<br/>44 files"]
    m_src_modules_cart["src/modules/cart/<br/>82 files"]
    m_src_modules_delivery["src/modules/delivery/<br/>102 files"]
    m_src_modules_inventory["src/modules/inventory/<br/>70 files"]
    m_src_modules_invoicing["src/modules/invoicing/<br/>59 files"]
    m_src_modules_locales["src/modules/locales/<br/>58 files"]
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
- `src/app.ts` — Exports `createApp()`, which builds one Express application: it registers the enabled modules, mounts the full middleware stack and routes, and returns the app together with its `boot`/`start`/`stop` lifecycle. Importing the file does nothing by itself. Building the app, not importing it, is what registers modules and mounts middleware. Nothing here decides to serve traffic; a separate entry point calls `start()`.
- `src/app/boot-rendering.ts` — Boots the layer that turns keys into human-readable text: translation files, mail templates, and admin-edited copy overrides. The web app and every scheduled job call it, so a mail reads the same wherever it is built. It must run after `registerModules` (on a tier with the `locales` module, that module's `onRegistered` installs the overlay reader) and after the database connects, because the overlay is read from the database.
- `src/app/config-routes.ts` — Defines the public `GET /config` endpoint: the single answer a client reads before it has a session. It returns the support email (`NODE_SUPPORT_EMAIL`) plus one member from each enabled module that has pre-sign-in data (e.g. `operator`). It lives here rather than in a module because the composed answer has no single owner. Each module supplies its own part and this file merges them without naming any. With no modules enabled, it still works and returns `supportEmail` alone.
- `src/app/config.ts` — Defines the app tier's own configuration and assembles the single list of every config slice a boot validates (infrastructure, kernel, app, and per-module). It lets any entry point judge the whole environment in one pass, including provider-selector probes, so typos are refused at boot rather than on the first request.
- `src/app/development-doubles.ts` — Provides the single runtime entry point from `src/` into `scenarios/`. When a process boots with `NODE_ENV=development`, it loads the development doubles at boot, which replaces a per-script `--import`. It uses a runtime `import()` because the production image has no `scenarios/` directory. A static import would break the build and the `src-cannot-reach-scenarios` dependency rule.
- `src/app/error-handling.ts` — Defines what happens to a failure nobody else handled, at two levels: inside a request (the Express global error handler) and outside one (process-level `unhandledRejection` / `uncaughtException` handlers). `installErrorHandling` wires both up.
- `src/app/jobs.ts` — Declares the scheduled jobs that belong to no module: the quarantine (upload) reaper, the orphaned-image sweep, and the outbox backstop sweep. Jobs owned by a module are declared on that module's manifest (`AppModule.jobs`) instead. See `docs/reference/ops.md#scheduled-jobs`.
- `src/app/process-boot.ts` — Holds the startup and shutdown sequences shared by the web process and the worker process, so the two cannot drift apart: a step added for one is a step the other has. It connects the stores and queue, sets up rendering and validation messages, and builds the graceful stop. It does not bind queue consumers (the worker's own last step) or open a listener (each process does that itself).
- `src/app/request-context.ts` — Groups the per-request context that the rest of a request reads: the request ID and the access log and observability handle. It exists so that this setup is one unit that is mounted before the routes. The request ID middleware is the exception, because the access log and every audit entry record the ID, so `createApp` mounts it earlier.
- `src/app/routes.ts` — Installs all HTTP routes on the Express app. Modules mount themselves through their manifests (`basePath` plus router), so this file iterates `enabledModules` without knowing any domain names. It also sets the default cache policy, the 405 handling, and the final 404 catch-all.
- `src/app/security-txt.ts` — Builds the body of the security.txt file (RFC 9116), served at the `/.well-known/security.txt` URL path, as a pure function over already-parsed settings, so the route and the tests share one source. It is opt-in: a fork never publishes the boilerplate author's contact by accident, and the file is withheld again once its `Expires` date has passed.
- `src/app/security.ts` — Groups the transport-level protections and body parsing for the Express app, because their order matters: `trust proxy` before the rate limiter (which keys on the resolved client IP), the rate limiter before body parsers (so throttled floods don't pay for parsing), and parsers before anything reading the request body. It exposes two install steps so `src/app.ts` can serve static files between them. Infrastructure supplies the handlers; this file decides which are installed and in what order.
- `src/app/static-assets.ts` — Installs the Express handler that serves uploaded images and other public assets from the configured public directory. Static serving is done in-app rather than by a reverse proxy so the safety guarantees stay testable by the project's test suite.
- `src/app/system-routes.ts` — Defines the system-level Express routes that serve the process itself rather than a business domain: the root ping, the liveness and readiness probes, and the security.txt disclosure route. It lives outside `src/modules` because these routes belong to no domain's business logic. `src/app/routes.ts` mounts the router at `/`.
- `src/app/telemetry.ts` — Installs Prometheus HTTP metrics on an Express app: per-request latency and an in-flight request gauge. It is meant to be mounted before the routes so the timer wraps the handler instead of running after it.
- `src/app/worker-process.ts` — Defines the worker process: it takes jobs off the broker (one copy per `worker` service) and runs the handlers for emails, image processing, webhook delivery and the like. The web process only publishes jobs. The worker also exposes a small HTTP listener for the container health check and the Prometheus scrape.
- `src/app/workers.ts` — Registers queue consumers for the worker process in this build. It names the infrastructure queues (email, urgent email, image) directly, collects module-owned queues from enabled modules' manifests, and starts draining the durable fallback queue for the channels the process's role serves.
- `src/domain-primitives/lifecycle.ts` — Defines a module's lifecycle as a pure event table: named events, each with the statuses it may start from (`from`), the single status it lands on (`to`), and optionally which actors may trigger it. `defineLifecycle` validates the table and returns a small set of query functions. The event-based shape mirrors Solidus/Symfony Workflow and Google AIP-216's one-verb-per-transition. The table itself stays in TypeScript; the contract carries only the status enum and `actions` flags.
- `src/domain-primitives/money.ts` — Defines `Money`, a branded integer type holding an amount in a currency's minor units, along with the helpers to convert it to and from decimal text and to do arithmetic on it. The API contract publishes decimal strings, but all arithmetic between the boundaries runs in integers, so totals stay exact and independent of the order of operations. Minor-unit exponents come from a table pinned in the repo rather than from `Intl`, because a currency's minor unit is not always a hundredth (JPY has none, KWD has a thousandth).
- `src/domain-primitives/postal-address.ts` — Defines the single canonical list of postal address fields that count as personal data and are encrypted at rest. It sits below every module tier so that orders, delivery, and the address book (which don't all depend on each other) can share one answer. It imports nothing.
- `src/domain-primitives/time.ts` — The single place where minute, hour and day durations are defined (in milliseconds and seconds), alongside a small set of zone-aware calendar helpers. It sits below every tier so `domain/` code can use it without importing a module. Retention windows, cooldowns and TTLs are written in terms of these constants (e.g. `7 * DAY_MS`, `days * DAY_SECONDS`).
- `src/globals.d.ts` — Ambient type augmentation for Express. It extends the `Request` interface in `express-serve-static-core` with the optional fields that middleware attaches (auth context, request id, locale, upload URLs, and so on). Every handler sees these fields without importing anything at the call site.
- `src/kernel/ability.ts` — Turns a resolved `Caller` into a CASL `Ability`, the object every authorization question is asked of. It is built per request from the rules the caller's role holds. CASL lets the same rules compile into a database query and pack for the browser. Rule keys come from `shared/authorization-keys.generated.yaml`, which the PHP twin reads byte-for-byte identically.
- `src/kernel/access/query.ts` — Compiles a caller's CASL rules into the MongoDB filter that answers them, so a read's restriction is generated from the same rules the route guard uses instead of each module hand-writing its own filter fragment. It fails closed: when no rule matches, the filter matches nothing. It is the kernel's only store-specific file besides `src/kernel/outbox.ts`.
- `src/kernel/access/tenant.ts` — Defines the single pinned `_id` of the deployment's one site and acts as the only place callers import it from. It lives in its own file so `permissions.ts` and other modules can import it without creating a dependency cycle.
- `src/kernel/authentication.ts` — Declares the kernel's authentication ports and the registry that holds them. A sign-in module supplies an `AuthResolver` (session credential to user), and an optional credential module supplies a `CredentialResolver` (`sk_…` machine keys). Each registers its implementation at boot. The kernel only knows where a credential travels on the request, and the modules know what the credential is.
- `src/kernel/config.ts` — Defines the kernel-level configuration: the step-up (re-authentication) freshness windows that `requireFreshAuth` enforces, and the retry/retention policy for the transactional outbox. It lives in the kernel rather than a sign-in module because any module with a money or identity route mounts `requireFreshAuth`, and modules may not reach into a sibling's config.
- `src/kernel/cookies.ts` — Defines the session cookie's name and the helpers for reading it, plus the `Authorization: Bearer` parser. The session cookie is a sign-in module's own credential. It is also the SSE-only auth path in `src/kernel/middlewares/authorizations.ts`. Reading an arbitrary cookie is left to `src/infrastructure/http/cookies.ts`.
- `src/kernel/events.ts` — In-process domain event bus. It lets two modules communicate when neither can import the other, which keeps the import graph acyclic (`no-circular` in `.dependency-cruiser.cjs`). It is not a broker: it has no durability, retry or replay.
- `src/kernel/middlewares/authorizations.ts` — Express guards built on the credential resolver in `src/kernel/authentication.ts`. They populate the request's auth state, reject unauthenticated or unauthorized callers, and gate sensitive actions on how recently the caller re-authenticated. Every rejection from the identity guards is audited or logged before the response is sent. Guards take an action and a subject, never a role name. `assertDeclared` rejects an undeclared rule, so a typo at a mount point fails at boot.
- `src/kernel/middlewares/locale-preview.ts` — Express middleware that lets staff preview a draft (switched-off) language's translated text. If the caller's first `Accept-Language` choice is a draft language and they are allowed to read drafts, the request is re-bound to that language. Everyone else keeps the live locale already chosen earlier, and no error is raised.
- `src/kernel/module-config.ts` — The boot-time configuration gate. It collects every configuration "slice" the application needs (from enabled modules plus caller-supplied app-level slices) and validates them in one pass. A misconfigured deployment then reports all its problems at once instead of one per restart. It exists so the kernel can aggregate configuration without naming any adapter.
- `src/kernel/outbox.ts` — Implements the transactional outbox. A domain event is written as a Mongo row in the same transaction as the state change it announces, and a relay publishes it afterwards. The in-process bus in `./events` has no durability. This is the durable path for events that must not be lost.
- `src/kernel/permissions.ts` — Declares the permission model's rules, sets and preset roles. It loads them once at import from two shared YAML artefacts, `shared/authorization-keys.generated.yaml` and `shared/rules/authorization-roles.generated.yaml`. The PHP twin reads the same files. The model follows CanCan/Solidus: a rule is one action on one subject, a set is a named bundle of rules, and a role is a list of sets. Roles are data and permissions are code. A deployment cannot invent a rule, and `assertDeclared` is where that is enforced. A malformed file throws at boot, not on the first request that needs it.
- `src/kernel/registry.ts` — The module registry: the kernel-level contract that turns the generated module list in `src/modules.ts` into a running application. A module is a typed value (a manifest) declaring everything it needs the application to do for it. This file defines the target and consumer interfaces a manifest can register, so that infrastructure and kernel code can work with modules without importing `src/modules/*`.
- `src/kernel/staff-read.ts` — Records the audit entry `admin.<resource>.viewed` when staff read someone else's record. A caller is treated as staff only if they hold the resource's wide-read rule (`display:<Subject>` or `read:<Subject>`). Customers reading their own data produce no event. It covers detail reads only, because a list read would write one entry per page.
- `src/kernel/translation.ts` — Defines the kernel's **translation port**. It is how read paths resolve user-authored content (a note's title, a page's description) into the caller's language. It is also how an owner's hard delete or erasure removes that entity's translation rows. The kernel declares the hook and the translation module registers the implementation, the same pattern as `src/kernel/authentication.ts`'s `AuthResolver`. Decorators over `createRepository` can therefore use translations without importing `src/modules/*` and creating a cycle.
- `src/main.ts` — The default process entry point: one process runs one app. It is what `npm start`, `npm run dev`, `e2e:serve`, `debug`, `dev:docker` and the production image's CMD run. Its main job is to enforce a strict startup order so that OpenTelemetry can patch express, http and the models before they load.
- `src/modules.ts` — The single registry of which domain modules this build serves. The module list itself lives in a generated file, so this file names no module. Adding or removing one means adding or deleting a folder under `src/modules/` and running `npm run regenerate`. This file re-exports that list and derives two helpers from it.
- `src/serve.ts` — Executable entry point (`#!/usr/bin/env node`) that builds the app with `createApp()`, registers process signal handlers, and starts it listening. It is the one place that actually calls `start()`. `main.ts` imports this rather than `./app` directly when it wants the app built, serving, and gracefully closed on a signal.
- `src/types/auth-context.ts` — Type-only module defining who is making a request (`AuthContext`), what an authorization rule may safely read about them (`Caller`), and what a service learns about the request that carried them (`CallerContext`). It decouples controllers, middleware and the `@kernel` resolver port from Mongoose `UserDocument` internals. Functions that build a `CallerContext` from a live request (`callerContextOf`/`tenantCallerContextOf`) live in `src/infrastructure/http/request.ts`, not here.
- `src/types/index.ts` — The public type barrel for the project. It re-exports generated API models, generated AsyncAPI types, and hand-written auth, utility and rate-limit types. Consumers import from one path (`@types`) and don't need to know which source a type comes from.
- `src/types/rate-limit-budget.ts` — Defines the `RateLimitBudget` interface: the pure data description of one rate-limit budget. Modules declare these on their manifest (`AppModule.rateLimits` in `@kernel/registry`), and `buildRateLimiter` (`@infrastructure/http/middlewares/rate-limit`) turns each one into an Express middleware. It lives in `src/types/` instead of beside `AppModule` because infrastructure must build limiters from this shape but may not import kernel. It may only import downward into `types`, which is erased at compile time.
- `src/types/same-members.ts` — Provides a single, reusable compile-time check that two unions name exactly the same members. It exists so that pairs of values that must not drift (for example, a list owned by the app tier and the contract's enum of the same values) can assert equality at type level, causing `tsc` to fail if a member is added on only one side.
- `src/types/server-image.ts` — Defines the types for the image portion of a write request as the server decides it, never as a client's body states it. Only the upload pipeline may set the image path, thumbnail path, and pending-image key, so this file lets request types swap out their client-supplied image fields for the server-decided ones.
- `src/worker.ts` — Entry point for the worker process. It is what `npm run dev:worker`, the `worker` compose service and the `worker` Deployment run. It uses the same image as `main.ts` with a different command. It boots the environment, tracing and development doubles in a fixed order, then builds and starts the worker. It exports nothing and runs on import.

---
[[target-repo_INDEX|← target-repo index]]
