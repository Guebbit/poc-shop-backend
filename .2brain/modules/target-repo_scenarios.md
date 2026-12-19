---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: scenarios/
<<<<<<< HEAD
files: 57
updated: 2026-12-15T06:49:01.611934+00:00
=======
files: 36
updated: 2026-12-19T06:41:53.062586+00:00
>>>>>>> core
---

# scenarios/

## Purpose

<<<<<<< HEAD
`scenarios/` builds the demo, e2e and test data for the backend. It defines named, whole-database states (`blank`, `furnished`, `shop`) and the scripts that load them into a database. It also holds the development-only test doubles and the `/__test/*` control surface used by the paired frontend's e2e suite. Nothing under `src/` imports it, so a production image can omit the whole folder.

## Key parts

- **Registry and scenario definitions**
  - `index.ts` collects every scenario and exposes the single `buildScenario` entry point.
  - `blank.ts`, `furnished.scenario.ts` and `shop.scenario.ts` define the three scenarios. `furnished` and `shop` are discovered by `npm run regenerate`.
  - `module-fixtures.ts` is the per-module fixture table that `blank` and `shop` both read.
  - `check.ts` verifies that each module's declared scenario guarantees match the subjects `buildScenario` actually returns.
- **Fixture data (module slices)**
  - `accounts.ts` holds seed account ids and logins.
  - `personas-schema.ts` is the only reader of `shared/scenarios/personas.generated.yaml`.
  - `access-model.ts` seeds the site, the accounts and their memberships.
  - `shop.ts` declares the shop module's account ids.
  - `products.ts`, `products-filler.ts`, `product-ids.ts`, `addresses.ts`, `locales.ts` and `notes.ts` are the per-module data slices.
  - `seed.ts` holds the shared "insert if absent" primitives.
  - `subjects.ts` and `collection-values.ts` supply ids and example values to the generated API client collections without loading module code.
- **Flows (`flows/`)**
  - `shop-history.ts` builds the shop's order history by driving the running app over HTTP: checkout, pay, ship, refund, cancel and so on.
  - `actions.ts` holds the verbs, `client.ts` is the `fetch`-based caller, and `loopback.ts` is a throwaway listener for when no server is bound.
  - `backdate.ts` moves each order, and the rows the app wrote for it, into the past.
- **Runners**
  - `apply.ts` is the `scenario:apply` CLI.
  - `run-server.ts` is the `npm run demo` entry and uses in-memory Mongo.
  - `run-live.ts` is the `npm run e2e:live` entry and uses real Mongo, Redis and RabbitMQ.
  - `config.ts` and `rate-limits.ts` hold the seeder config and the rate-limit overrides for scripted drivers.
- **Support (`support/`)**
  - `demo.ts` mounts the `/__test/*` routes and restores scenarios.
  - `database-snapshot.ts` and `demo-clock.ts` provide the snapshot/restore and the fake `Date`.
  - `development-doubles.ts` registers the doubles.
  - `doubles/` holds the fake OAuth provider, the `log` and `outbox` mail transports, and the fake PSP with its register file and `levers.ts` endpoints.

## How it connects

- **`src/`, `src/infrastructure/`, `src/modules/*`:** scenario files import modules directly (account, users, products, cart, orders, payments, inventory, delivery, invoicing, returns, locales, notes, webhooks) to seed their rows and doubles. The dependency runs one way only. The runners boot the real app and use shared config and runtime code. `personas-schema.ts` lives here because infrastructure must not import `scenarios/`.
- **Frontend e2e and `shared/`:** the personas YAML supplies logins. The paired frontend's e2e suite runs against `run-server.ts` or `run-live.ts` instead of a hand-written mock.
- **`scripts/` and `scripts/contracts/`:** `npm run regenerate` discovers `*.scenario.ts` files and generates the registry. The generated API client collections read `subjects.ts`, `product-ids.ts` and the values files.
- **`docs/`:** no relationship is documented in the source material.

## Where to start

- `index.ts`: shows which scenarios exist and how `buildScenario` assembles them.
- `flows/shop-history.ts`, with `support/demo.ts`: the first shows how demo history is produced through the real API, and the second shows how the e2e control surface restores scenarios.
=======
`scenarios/` holds everything that exists only to seed, demo and e2e-test the backend: named whole-database states ("scenarios"), the seed accounts and their credentials, the entry points that boot the app against those states, and the test doubles that stand in for real providers. It sits outside `src/` on purpose, so a production image can omit the whole folder without anything under `src/` noticing.

## Key parts

- **Scenario registry and definitions**
  - `index.ts` collects every named scenario: `blank` plus each `*.scenario.ts` file, found through a generated module.
  - `blank.ts` is harness infrastructure only: the access model, the named accounts, and the baseline fixtures.
  - `furnished.scenario.ts` is the default scenario. It adds every `moduleFixtures` fixture on top.
  - `module-fixtures.ts` is the per-module fixture table. `waves.ts` orders its async steps by dependency, for example `products` after `locales`.
- **Seed data**
  - `seed.ts` is the domain-agnostic primitive that inserts a fixture with a pinned `_id` only if it is missing.
  - Per-module slices are `users.ts`, `notes.ts`, `locales.ts` and `webhooks.ts`. The webhooks slice is inert unless `NODE_WEBHOOK_DEMO_SINK_URL` is set.
  - `collection-values.ts` defines the `CollectionValues` shape that modules use to contribute example request values to the generated API client collections. The values themselves live in `scenarios/values/<module>.ts`.
- **Accounts and access**
  - `accounts.ts` holds the fixed ids and logins. Logins, states and roles come from `shared/scenarios/personas.generated.yaml`, read only through `personas-schema.ts`.
  - `subjects.ts` exposes the admin and user ids and credentials to consumers that cannot import module code, mainly the generated client collections.
  - `access-model.ts` drives the `access` module to create a site with its presets and place the seed accounts in it.
- **Config and environment**
  - `config.ts` defines the `NODE_SEED_*` password and TOTP-secret variables, each with a public fallback, plus the demo webhook sink address.
  - `rate-limits.ts` holds the rate-limit overrides for scripted drivers. It is never meant for a deployment.
  - `support/scripted-environment.ts` applies environment overrides as an import side effect, so they take effect before other modules load.
- **Entry points**
  - `apply.ts` backs `npm run scenario:apply` and `scenario:apply:reset`. It seeds a database and can run before the server it seeds.
  - `run-server.ts` backs `npm run demo`. It runs the real API on an in-memory Mongo, seeded from the default scenario.
  - `run-live.ts` backs `npm run e2e:live`. It runs the real app against real Mongo, Redis and RabbitMQ.
  - `support/live-guards.ts` refuses to start the live entry unless it is local and was started on purpose.
- **Demo control surface (`support/`)**
  - `demo.ts` defines the `/__test/*` routes used by the paired frontend's e2e suite.
  - `database-snapshot.ts` empties the database, snapshots it in memory and restores it. `live-broker.ts` waits for RabbitMQ to go quiet before a snapshot and purges it before a restore.
  - `demo-clock.ts` is a `Date`-only fake clock for time journeys.
  - `ephemeral-mongo.ts` picks an external Mongo (`NODE_TEST_MONGO_URI`) or starts an in-process one through `ephemeral-mongod.ts`.
- **Test doubles (`support/development-doubles.ts`, `support/doubles/`)**
  - `development-doubles.ts` is the entry that a dev process loads. It loads `.env` and registers the doubles through `doubles/register.ts`.
  - The doubles are a fake OAuth provider (`account/`), the `log` and `outbox` mail transports, and a webhook-sink SSRF exemption with its test CA.
- **`tools/generate-webhook-sink-tls.ts`** regenerates the committed TLS fixtures for the webhook sink using `openssl`. It is an authoring-time script.

## How it connects

- **Modules under `src/modules/`** (`access`, `account`, `locales`, `notes`, `users`, `webhooks`): scenario files import each module's repository, model and factories directly. The dependency is one-way, because `src/` never imports `scenarios/`. `access-model.ts` calls into `access`. The `account` double registers into its OAuth registry. Deleting a module means deleting its scenario slice, for example `notes.ts`.
- **`src/infrastructure/` and its `adapters/` and `http/`**: the entry points boot the app through `createApp`, passing `installDemo` and `restoreScenario`. The doubles register into registries that infrastructure resolves from. `personas-schema.ts` lives here rather than in infrastructure because infrastructure must not import `scenarios/`.
- **`shared/scenarios/personas.generated.yaml`** is the source of the account logins.
- **`scripts/` and `scripts/contracts/`**: `npm run regenerate` discovers `*.scenario.ts` files and produces the generated scenario module and the client collections. The collections read `subjects.ts`, and `.dependency-cruiser.bootstrap.cjs` keeps it from importing anything under `api.generated/`.
- **Repository root**: the npm scripts (`demo`, `e2e:live`, `scenario:apply`) and the `.env` file that `development-doubles.ts` loads.

## Where to start

- `index.ts`, then `module-fixtures.ts`: they show how scenarios are named and how the per-module fixtures are put together.
- `run-server.ts` together with `support/demo.ts`: they show how a scenario is booted and then reset through `/__test/*`.
>>>>>>> core

## Connected modules
```mermaid
flowchart LR
    m_scenarios["scenarios/"]
<<<<<<< HEAD
    m_docs["docs/<br/>79 files"]
    m_scripts["scripts/<br/>124 files"]
=======
    m_scripts["scripts/<br/>93 files"]
>>>>>>> core
    m_scripts_contracts["scripts/contracts/<br/>47 files"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>167 files"]
    m_src_modules["src/modules/<br/>267 files"]
    m_src_modules_account["src/modules/account/<br/>221 files"]
    m_src_modules_cart["src/modules/cart/<br/>82 files"]
    m_src_modules_delivery["src/modules/delivery/<br/>102 files"]
    m_src_modules_inventory["src/modules/inventory/<br/>70 files"]
    m_src_modules_invoicing["src/modules/invoicing/<br/>59 files"]
    m_src_modules_locales["src/modules/locales/<br/>58 files"]
    m_src_modules_notes["src/modules/notes/<br/>54 files"]
    m_src_modules_orders["src/modules/orders/<br/>159 files"]
    m_src_modules_payments["src/modules/payments/<br/>125 files"]
    m_scenarios --- m_docs
    m_scenarios --- m_scripts
    m_scenarios --- m_scripts_contracts
    m_scenarios --- m_src
    m_scenarios --- m_src_infrastructure
    m_scenarios --- m_src_modules
    m_scenarios --- m_src_modules_account
    m_scenarios --- m_src_modules_cart
    m_scenarios --- m_src_modules_delivery
    m_scenarios --- m_src_modules_inventory
    m_scenarios --- m_src_modules_invoicing
    m_scenarios --- m_src_modules_locales
    m_scenarios --- m_src_modules_notes
    m_scenarios --- m_src_modules_orders
    m_scenarios --- m_src_modules_payments
    style m_scenarios stroke-width:3px
```

[[target-repo_ROOT|/ (repository root)]] · [[target-repo_docs|docs/]] · [[target-repo_scripts|scripts/]] · [[target-repo_scripts_contracts|scripts/contracts/]] · [[target-repo_src|src/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules|src/modules/]] · [[target-repo_src_modules_account|src/modules/account/]] · [[target-repo_src_modules_cart|src/modules/cart/]] · [[target-repo_src_modules_delivery|src/modules/delivery/]] · [[target-repo_src_modules_inventory|src/modules/inventory/]] · [[target-repo_src_modules_invoicing|src/modules/invoicing/]] · [[target-repo_src_modules_locales|src/modules/locales/]] · [[target-repo_src_modules_notes|src/modules/notes/]] · [[target-repo_src_modules_orders|src/modules/orders/]] · … and 5 more

## Files
<<<<<<< HEAD
- `scenarios/access-model.ts` — Seeds the demo installation's access model: one site (tenant) plus the seed accounts from `scenarios/accounts.ts`, each placed in it with its memberships. It is kept apart from `accounts.ts` because it drives the `access` module, while `accounts.ts` holds only ids and logins that module-free builds (such as the generated client collections) still read.
- `scenarios/accounts.ts` — Defines who the seed (demo/e2e) accounts are: their fixed ids, their login credentials, and the data published about them. Logins, states and roles come from `shared/scenarios/personas.generated.yaml` (via `personas-schema`), while the ids live here because other scenario files seed rows owned by these people and import the id from this file. Passwords stay plaintext because the schema's pre-save hook hashes them. The paired frontend's e2e reads logins from the scenario description (`seedCredentials`), so it keeps no copy.
- `scenarios/addresses.ts` — Defines the address-book slice of the demo dataset and the seed routine that inserts it. It gives the admin two entries (so "exactly one default" is observable), the ordinary customer one, and the second-user persona one. The ordinary customer's entry is the one that orders placed by the flow runner freeze a copy of as `shippingAddress`/`billingAddress`. That lets "an order remembers where it was sent" be checked against a book that can still change.
- `scenarios/apply.ts` — The CLI runner behind `npm run scenario:apply` (and `scenario:apply:reset`). It seeds the database with data (`db:sync` owns schema). It boots the real app in-process, applies safety gates, connects, and makes one call into `buildScenario`. It holds no scenario internals. It exists so a fresh dev, test or container database can be populated with a demo scenario (default `shop`), including history created by driving the real API endpoints.
- `scenarios/blank.ts` — Defines the `blank` scenario: harness infrastructure only. It seeds the access model, the named user accounts, and the `moduleFixtures` entries marked `baseline`, and nothing else. Behaviour e2e specs that create what they assert restore into this scenario instead of `furnished`.
- `scenarios/check.ts` — Keeps a scenario's declared guarantees (`AppModule.scenario`) equal to the subjects it actually offers, which is the id map `buildScenario` returns and `GET /__test/scenario` serves. It checks both directions. A guarantee with no row is a promise the backend can't keep. A subject no module declares is left over from a deleted module.
- `scenarios/collection-values.ts` — Defines the `CollectionValues` interface: the shape of what a single module contributes as example values for the generated API client collections. Each module keeps its values next to its other fixtures in `scenarios/values/<module>.ts`, so they travel with the module and nothing central needs to list them.
- `scenarios/config.ts` — Defines the config slices for the demo seeder and demo webhook sink: the `NODE_SEED_*` variables, each with a committed, public fallback, and the sink's address. These are read through the shared config layer, so a blank value counts as unset. They are not part of the app's boot gate, because the seeder is a script and production sets none of these variables.
- `scenarios/flows/actions.ts` — Defines the "verbs" that the shop's scenario history is written in: one function per user or operator action (stock, checkout, pay, ship, hold, and so on). Each is a thin wrapper over the HTTP endpoint a browser would call. They go through the real request path instead of calling a service. This is the only way the audit entries, actor scope and domain events come out right, because the middleware stack (authentication, caller context, rate limiters) has to run.
- `scenarios/flows/backdate.ts` — Moves a flow-produced order, and everything the application wrote because of it, into the past. Flows run at boot, so without this every demo-shop order would be dated the minute the container started, leaving analytics charts with no trend and date filters with nothing outside them. Backdating is done per order (never a blanket shift) so the order, payment, shipment, hold, stock movements and audit rows stay consistent about when things happened.
- `scenarios/flows/client.ts` — The HTTP caller that the scenario flow runner uses to drive the app. It holds one base URL and one bearer token, and it reads each response's status and body so that individual flows don't have to. It uses the runtime's `fetch` rather than supertest because it runs during a container boot (`db:bootstrap` → `scenario:apply`), where devDependencies may not be installed.
- `scenarios/flows/loopback.ts` — Provides a throwaway HTTP listener for driving the Express app over real HTTP without publishing a port. It exists for moments when the app isn't otherwise listening: the demo profile drives its flows before the real server binds `NODE_PORT` (so the paired frontend's readiness probe never sees a half-built shop), and some callers have no server at all.
- `scenarios/flows/shop-history.ts` — Builds the `shop` scenario's order book by driving the running application over HTTP instead of inserting rows. Orders are placed at `POST /cart/checkout`, paid, shipped, and (where the story needs it) declined, refunded, canceled or deleted through the endpoints a person would use. As a result, the payments, stock movements, reservations, shipments, audit entries and analytics events behind the orders are produced by the real code. The flow runs once per process, and its result is kept in memory and replayed on every restore.
- `scenarios/furnished.scenario.ts` — Defines the `furnished` scenario: it seeds the access model plus every `moduleFixtures` fixture that still exists in the tree, as starting rows only (no history is driven). It is the fallback default in `scenarios/index.ts` when there is no `shop` scenario, so a repo cut without the shop still opens on every present module's fixtures. It is discovered by `npm run regenerate`.
- `scenarios/index.ts` — The scenario registry: it collects every named, whole-database state the repo can seed (`blank` plus each generated `scenarios/<name>.scenario.ts` fixture) and exposes a single `buildScenario` entry point. Scenario files import their modules directly, never the reverse, so a production image can omit the whole `scenarios/` folder without anything under `src/` noticing.
- `scenarios/locales.ts` — Provides the dynamic locale tier's slice of the demo dataset: five languages chosen to cover every state a language and its entries can be in, plus sixteen translated entries. It also supplies the module's seed function and one demo-history step. Rows are inserted directly rather than through the repository call that normally bumps `revision`, so `revision` is stated explicitly in the fixtures.
- `scenarios/module-fixtures.ts` — Defines the `shop` scenario's per-module fixture table and small helpers over it. It is separate from `scenarios/index.ts` so that `blank.ts` can read the table too, without the two files importing each other. `index.ts` builds both `blank` and `shop` from these entries.
- `scenarios/notes.ts` — Defines the `notes` module's slice of the demo dataset: a handful of notes in each status, so the module's screens open on real content. It is module-owned. Deleting the module deletes this file, which also removes its fixture entry.
- `scenarios/personas-schema.ts` — Defines the Zod schema for `shared/scenarios/personas.generated.yaml` and is the single place that reads that file. It exposes the demo login accounts by the persona name the paired frontend's journeys use. It lives under `scenarios/` rather than `src/infrastructure/` because infrastructure must not import `scenarios/`.
- `scenarios/product-ids.ts` — Holds the pinned catalogue (product) ids used by the test scenarios. It is kept separate from `./subjects.ts` and imports nothing, so the generated API collections can read the ids without loading a module. It belongs to the `products` strip: the strip deletes this file along with the shop, and everything that names it goes with it.
- `scenarios/products-filler.ts` — Builds the catalogue's combinatorial "filler" product rows from a few hand-picked word lists using plain nested loops, not a random generator, so the demo catalogue is identical on every boot and restore. It supplies only words, prices, stock, weights and tax treatment. `./products` attaches ids and images. The catalogue is a bilingual (English and Italian) pet-supply retailer.
- `scenarios/products.ts` — Defines the catalogue's slice of the demo dataset: a set of named product records plus per-locale copy. `scenarios/apply.ts` seeds these rows into a live database. `tests/integration/scenarios/shop.test.ts` seeds them into a throwaway database and checks the API's answers against the generated response schema. Fields a record omits fall back to the product model's `default:` through `makeProduct`.
- `scenarios/rate-limits.ts` — Defines the environment-variable overrides that raise rate-limit budgets for scripted drivers of the API, as opposed to people browsing it. Scripts such as `run-server.ts` (serving the paired e2e suite) and `apply.ts` (building the shop's history) send hundreds of requests from one address within seconds, which the anti-automation limiters would otherwise refuse. The resulting 429 would land on an arbitrary request and look like a broken login. These overrides are never meant for a real deployment.
- `scenarios/run-live.ts` — The entry point for `npm run e2e:live`. It runs the real application against real Mongo, Redis and RabbitMQ, and adds the demo's reset surface. It boots like `src/main.ts`: tracing first, then the development doubles, then the app, then the signal handlers. A reset is one request that replays rows from memory, so no process has to boot the app and replay the whole shop history.
- `scenarios/run-server.ts` — Entry script for the demo profile (`npm run demo`). It boots the real API against an in-memory MongoDB, seeds it from the default scenario (`shop`, else `furnished`, else `blank`), and serves on `NODE_PORT`. Cache and queue run `disabled`, so it needs no Docker, Redis or broker. The paired frontend's dev server and e2e suite run against it in place of a hand-written mock.
- `scenarios/seed.ts` — The seeding primitive that every scenario module writes fixtures through. It defines a minimal repository shape and two "insert if absent" helpers, and knows nothing about any particular domain.
- `scenarios/shop.scenario.ts` — Defines the `shop` scenario: the `furnished` starting rows (the access model and every `moduleFixtures` fixture) followed by the order book that `scenarios/flows/shop-history.ts` plays out. It is discovered by `npm run regenerate` (which generates the scenario registry), so removing the scenario means deleting this file rather than editing the registry.
- `scenarios/shop.ts` — Declares the demo account ids owned by the shop module. Keeping them in a module-owned file means a build without the shop includes none of these ids. The account definitions themselves are not in this file.
- `scenarios/subjects.ts` — Exposes the named ids and credentials of Core's two seeded accounts (admin and ordinary user) for consumers that can't import module code but still need to target a specific seeded row. Its main consumer is the generated API client collections, which use these values to build examples that need a *working* request.
- `scenarios/support/database-snapshot.ts` — The demo profile's restore machinery: empty the database, read it whole into memory, and write a copy back. It was split out of `src/infrastructure/runtime/database.ts` because connection lifecycle is a separate concern from taking and replaying a snapshot. Only `./demo` and `scenarios/apply.ts` use it.
- `scenarios/support/demo-clock.ts` — Provides the demo profile's clock: a `Date`-only fake (built on `@sinonjs/fake-timers`) that time-travel journeys can move forward. Only `Date` is faked because the Mongo driver and Node keep their own timers (heartbeats, socket timeouts) that must keep running for round trips to work. It mirrors the choice made in `tests/support/clock.ts` for jest.
- `scenarios/support/demo.ts` — The control surface for the two `scenarios/` entries that serve the paired frontend's e2e suite: `run-server.ts` (`npm run demo`, in-memory) and `run-live.ts` (`npm run e2e:live`, real Mongo, Redis and RabbitMQ). Each passes `installDemo` and `restoreScenario` to `createApp`. It mounts test-only `/__test/*` routes and restores named scenarios. Nothing under `src/` depends on it, so a deployed backend has none of these routes. There is no auth, because both entries bind to loopback only and refuse a deployment.
- `scenarios/support/development-doubles.ts` — The entry point that development processes load to get test doubles (fake payment provider, mail log, OAuth stand-in) wired in before serving. Production has none of these in `src/` or its image, so this file is the only way they enter a process. On import it loads `.env`, applies defaults for three variables, and registers the doubles.
- `scenarios/support/doubles/account/development.ts` — Declares the `account` module's development double: a fake OAuth provider. The file sits in the module's own `doubles/account` folder, next to `./oauth-fake`, so the module owns its stand-in.
- `scenarios/support/doubles/account/oauth-fake.ts` — A test double for an OAuth identity provider. It makes no network call and shows no consent screen. It lets Cypress specs, the development doubles and tests exercise the real OAuth login flow end to end without leaving the app. It is never registered by production code.
=======
- `scenarios/access-model.ts` — Seeds the access model for the demo scenarios: it bootstraps a site (tenant) with its presets and places the seed accounts from `scenarios/accounts.ts` into it as memberships. It is kept apart from `accounts.ts` because this half drives the `access` module, while `accounts.ts` holds only ids and logins, which builds with no module (such as the generated client collections) still read.
- `scenarios/accounts.ts` — Defines who the seed (demo/e2e) accounts are: their fixed ids, their login credentials, and the data published to the paired frontend. Logins, states and roles come from `shared/scenarios/personas.generated.yaml` (via `personas-schema`); the ids live here because other scenario files seed rows owned by these people and import the id from this file. Passwords stay plaintext because the user schema's pre-save hook hashes them.
- `scenarios/apply.ts` — The runner behind `npm run scenario:apply` (and `scenario:apply:reset`). It seeds a database with a named scenario's data (`db:sync` owns the schema). The file itself only does the gating, boots the app in-process, makes the connection, and makes one call into `buildScenario`. It is designed to run before the server it seeds, for example in a container boot.
- `scenarios/blank.ts` — Defines the `blank` scenario: harness infrastructure only, meaning the access model, the named user accounts, and the `moduleFixtures` entries marked `baseline`. Behaviour e2e specs that create everything they assert restore into this scenario instead of `furnished`.
- `scenarios/collection-values.ts` — Defines the `CollectionValues` interface: the shape of one module's contribution of example request values to the generated API client collections. Each module keeps its values beside its other fixtures in `scenarios/values/<module>.ts`, so they travel with the module and no central file has to name them.
- `scenarios/config.ts` — Defines the config slices for the seeder and the demo: the `NODE_SEED_*` password and TOTP-secret variables, each with a committed, public fallback, plus the address of the demo webhook sink. These are not part of the app's boot gate (the seeder is a script and production has none of these variables), but they are read through the same config layer, so a blank value means "unset" here too.
- `scenarios/furnished.scenario.ts` — Defines the `furnished` scenario: the access model plus every `moduleFixtures` fixture the tree still has, seeded as starting rows only. It is the default scenario (`scenarios/index.ts`), so the repo opens with every present module's fixtures loaded. It is discovered by `npm run regenerate`.
- `scenarios/index.ts` — The scenario registry: every named, whole-database state this repo can seed. That is `blank` plus each `scenarios/<name>.scenario.ts` file, collected through a generated module. Scenario files import their module's repository, model and factories directly, never the reverse. A production image can therefore omit the whole folder without anything under `src/` noticing.
- `scenarios/locales.ts` — Defines the dynamic locale tier's slice of the demo dataset: five languages and seven translated entries, each chosen to exercise a distinct state a language or its entries can be in. It also provides the seed function that inserts them. `revision` is set explicitly on the fixtures because these rows bypass the repository call that normally bumps it.
- `scenarios/module-fixtures.ts` — Holds the per-module fixture table: the rows that exist before anyone uses the app. It is separate from `scenarios/index.ts` so that `blank.ts` can read it without the two files importing each other. `index.ts` builds both `blank` and `furnished` from these entries.
- `scenarios/notes.ts` — Provides the `notes` module's slice of the demo dataset: a handful of notes in each status so the module's screens open with data. It is self-contained, so deleting the module means deleting this file too.
- `scenarios/personas-schema.ts` — Defines the Zod schema for `shared/scenarios/personas.generated.yaml` (the demo login accounts, keyed by the persona names the paired frontend's journeys use) and is the single place that reads that file. It lives under `scenarios/` rather than `src/infrastructure/` because infrastructure must not import `scenarios/`.
- `scenarios/rate-limits.ts` — Defines the rate-limit environment overrides a scripted driver (the e2e server runner, the live runner) needs, as opposed to a person browsing. A script hits the API from a single address within seconds, which every rung of the anti-automation ladder refuses. A refusal lands on an arbitrary request and looks like "login is broken". This file raises every budget, not just the global one. It is never meant for a deployment.
- `scenarios/run-live.ts` — The live e2e entry point (`npm run e2e:live`). It boots the real application against real Mongo, Redis and RabbitMQ and adds the demo's reset surface. A reset is a single request that replays rows from memory. It does not need a process that boots the app and seeds the scenario again.
- `scenarios/run-server.ts` — Entry point for the demo profile (`npm run demo`). It boots the real API against an in-memory MongoDB, seeds it from the default scenario, and serves on `NODE_PORT`, with no Docker, Redis or broker. The paired frontend's dev server and e2e suite run against it in place of a hand-written mock. Several instances can run side by side, each with its own in-memory Mongo. Nothing under `src/` knows about this profile.
- `scenarios/seed.ts` — The domain-agnostic seeding primitive that every scenario module writes fixtures through. It defines a minimal repository shape and a single helper that inserts a fixture with a pinned `_id` only if it is not already present. It has no knowledge of any specific domain.
- `scenarios/subjects.ts` — Exposes the ids and login credentials of Core's two seeded accounts (admin and ordinary user) for consumers that cannot import module code but still need to target a specific seeded row. The main consumer is a generated API client collection. The file deliberately imports only `@scenarios/accounts` and nothing generated. The collections that read it are loaded on demand, and the bundler must never reach `api.generated/` (guarded by `.dependency-cruiser.bootstrap.cjs`).
- `scenarios/support/database-snapshot.ts` — The demo profile's restore machinery: empty the database, read it whole into memory, and write a copy back. It was split out of `src/infrastructure/runtime/database.ts` because connection lifecycle is a different concern from taking and replaying a snapshot, and only `./demo` and `scenarios/apply.ts` need this half. It also holds the helpers for the seeder's "seed marker" note.
- `scenarios/support/demo-clock.ts` — Provides the demo profile's clock: a `Date`-only fake, built on `@sinonjs/fake-timers`, that "time journeys" can move forward. Only `Date` is faked because the Mongo driver and Node keep their own timers (heartbeats, socket timeouts), and faking those would freeze round trips. It mirrors the choice made by `tests/support/clock.ts` for jest.
- `scenarios/support/demo.ts` — Defines the `/__test/*` control surface used by the paired frontend's e2e suite. It serves two `scenarios/` entries: `run-server.ts` (`npm run demo`, in-memory) and `run-live.ts` (`npm run e2e:live`, real Mongo, Redis and RabbitMQ). Both pass `installDemo` and `restoreScenario` to `createApp`. Nothing under `src/` knows about it, so a deployed backend has no such routes. There is no auth, because both entries bind loopback only and refuse a deployment.
- `scenarios/support/development-doubles.ts` — The entry point a development process loads to get test doubles (fake payment provider, mail log, OAuth stand-in) that don't exist in production code or the image. On import it loads `.env`, applies developer-machine defaults for two environment variables, and registers the doubles in the registries the application resolves from.
- `scenarios/support/doubles/account/development.ts` — The `account` module's development double: it makes the fake OAuth provider available under the name `fake`. It lives in its own folder, alongside `./oauth-fake`, so the module owns its stand-in.
- `scenarios/support/doubles/account/oauth-fake.ts` — A test double for an OAuth identity provider: no network call and no consent screen. It lets Cypress specs, tests, and the development profile run a full social-login flow inside the app. It is never shipped and is registered into the OAuth registry only by the development doubles and by tests that need it.
>>>>>>> core
- `scenarios/support/doubles/mail-log.ts` — Defines the `log` mail transport, a test double that is never shipped. It renders the message, so a broken template still fails where it is sent, but opens no socket. nodemailer's `jsonTransport` returns the message as JSON instead of delivering it.
- `scenarios/support/doubles/mail-outbox.ts` — A test-double mail transport (the `outbox` transport, never shipped) that stores every email in memory instead of sending it. The demo's `GET /__test/emails` endpoint and tests read the stored mail back, so flows like password reset can assert on the token the email carries. It renders no HTML. Specs assert on the template name and data.
- `scenarios/support/doubles/payments/fake.ts` — The fake PSP (payment service provider): a test double that is never shipped. It lives outside `src/` and is registered only by the development doubles and the jest setup (`./register`). It makes no external calls, but imitates a real PSP's shape. It hands back an intent reference for the browser to finish against, answers with asynchronous states (`requires_action`, `processing`) as well as terminal ones, and signs its webhooks. Demos and e2e tests can therefore exercise the 3-D Secure and webhook paths without a provider account.
- `scenarios/support/doubles/payments/levers.ts` — Defines the payments "levers" for the demo profile: two test-only HTTP endpoints that steer the fake payment provider (PSP). `POST /__test/payments/refund-failure` makes the fake refuse an order's refunds (or stop refusing). `POST /__test/payments/dispute` has the buyer's bank dispute an order's payment, or move an existing dispute along. It sits beside `./fake` because `payments` is a `tier:shop` module and the core tiers have no such folder. The module header says a generated levers file is rebuilt from the folders that remain, so the demo control surface (`scenarios/support/demo.ts`) never names a module.
- `scenarios/support/doubles/payments/register.ts` — Registers the fake payment service provider (PSP) in the payments registry as a lazy stand-in. Registering loads nothing. The real fake in `./fake` is dynamically imported only when something first calls a provider method, such as opening an intent. The file sits in its own folder alongside `./fake` because `payments` is a `tier:shop` module. The core tiers carry no such folder, and a generated modules file is rebuilt from the folders that remain.
- `scenarios/support/doubles/register.ts` — Puts the test doubles into the registries the application resolves from. It is the single list of what a dev, demo or test process fakes. It lives outside `src/`, so production never imports it.
- `scenarios/support/doubles/webhook-sink.ts` — A test double (never shipped) that makes the demo webhook sink reachable and trusted by a process running the development doubles. The sink sits on loopback or a private compose address, which the SSRF guard normally refuses. This file registers the sink's origin as an SSRF exemption and adds the sink's test CA to the process's trusted TLS roots. Production code therefore carries no exemption of its own.
- `scenarios/support/ephemeral-mongo.ts` — Decides where a test suite or the demo profile gets its Mongo. It uses an external server if `NODE_TEST_MONGO_URI` is set. Otherwise it starts an in-process `mongod` through a starter function that the caller supplies. This file contains only the branching. It does not start anything itself. It mirrors `startRedis()` in `tests/replicas/support/redis.ts`.
- `scenarios/support/ephemeral-mongod.ts` — Actually starts an in-process `mongod` using `mongodb-memory-server`. It is the half of `startEphemeralMongo` that has to live outside `src/`. `mongodb-memory-server` is a devDependency, and the `not-to-dev-dep` rule bars `src/` from reaching it. One copy serves the scenario runner and the test setup code.
- `scenarios/support/live-broker.ts` — Gives the live E2E entry a view of RabbitMQ. The demo is built once at boot and replayed by every `POST /__test/restore`. Mail and image jobs queued by the build are picked up by a worker shortly afterward, so this file lets the build wait until the broker is quiet before the snapshot is captured. It also lets a restore empty the broker before rows are written back, so a previous spec's jobs do not run against the restored demo.
- `scenarios/support/live-guards.ts` — Safety gate for the "live entry" (`scenarios/run-live.ts`), which mounts the unauthenticated `/__test/*` control surface over a real Mongo, Redis and RabbitMQ. It refuses to start unless the process is clearly a deliberately started CI runner or laptop reachable only from this host. No single check is sufficient on its own; all three must pass.
- `scenarios/support/no-human-challenge.ts` — Provides `withoutHumanChallenge`, a helper that builds a scenario with the human-challenge (antibot) provider turned off. The flow runner signs in and pays over real HTTP and cannot solve a challenge, so with a provider enabled the first login would be refused and the shop would never be built. See `src/modules/antibot/module.ts` for the antibot module.
- `scenarios/support/scripted-environment.ts` — Establishes the environment a seed script runs under, as a side effect of being imported. It exists as a separate module because ES imports are hoisted: statements in `apply.ts` would run after every static import had loaded, but the rate-limit middleware builds its limiters at import time from the environment as it is then. Imported right after dotenv and before anything else, this module runs first, so everything that reads the environment while loading sees the overrides.
- `scenarios/tools/generate-seed-images.ts` — A one-off CLI tool (`npm run tool -- scenario:images`) that generates the demo catalogue's images. For each product and user role it downloads a seeded photo from Lorem Picsum. It then runs the photo through the same digest and thumbnail pipeline that real uploads use. The results go into `public/images/seed/`, and two generated JSON manifests record the resulting URLs. It is not part of `regenerate`, because it needs the network and produces binary output that should be reviewed before commit.
- `scenarios/tools/generate-webhook-sink-tls.ts` — Authoring-time script (`npm run tool -- scenario:tls`) that regenerates the demo webhook sink's TLS fixtures: a test CA, plus a leaf certificate and key signed by it. The output is committed under `scenarios/support/tls/`, so normal runs never need `openssl`. It exists to remake the fixtures when their ten-year validity runs out.
- `scenarios/users.ts` — Defines the user-directory slice of the demo dataset. It builds user rows for every named persona account (root, customer, and the newer tenant-role personas and staff) and for ten further filler customers. It exposes seeding functions that write them idempotently. Ids and credentials for the named accounts come from `@scenarios/accounts`. The persona state comes from `shared/scenarios/personas.generated.yaml`, loaded through `personas-schema`.
- `scenarios/values/cart.ts` — Supplies the `cart` example values used by the generated API client collections. It is a small data-only module that declares what sample values to use for cart-related properties.
- `scenarios/values/orders.ts` — Supplies the `orders` example values for the generated API client collections (Bruno). Order ids can't be literals because the demo shop's orders come from real checkouts and get new ids every time the shop is built. So this file emits a `{{orderId}}` collection-variable placeholder instead of an id that would 404. Per the file's doc comment, the orders section's own first probe fills that variable.
- `scenarios/values/products.ts` — Supplies example values for the `products` generated API client collections. It pins request parameters to a known seeded catalogue row (by id), so generated requests reference a product that actually exists.
- `scenarios/waves.ts` — Generic dependency-wave ordering for a named set of async steps. It lets `scenarios/module-fixtures.ts` seed `products` after `locales` without a hand-written special case. A dependency name that isn't a key of the set is ignored, so a dependency survives its target being deleted without any edit to the dependent entry.
- `scenarios/webhooks.ts` — Supplies the webhooks module's slice of the demo dataset. It seeds one demo webhook subscription that points at a local sink (`webhook-tester`, or the frontend's Cypress listener). By default it seeds nothing: it only acts when `NODE_WEBHOOK_DEMO_SINK_URL` is set. This keeps developers who never enable the `integrations` compose profile from getting a dead subscription that auto-disables in their logs.
- `scenarios/wishlist.ts` — Defines the wishlist slice of the demo seed dataset: one wishlist per demo account, containing only publicly visible products. Restricting to visible products matters because a line pointing at a soft-deleted or inactive product (e.g. `heaterSoftDeleted`, `bundleInactive`) would show up as a hole on the storefront wishlist page, since the scoping rules refuse to return those products.

---
[[target-repo_INDEX|← target-repo index]]
