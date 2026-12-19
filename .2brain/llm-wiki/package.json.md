---
source: package.json
<<<<<<< HEAD
source_sha256: 6c15f7a4be2732b18afda953a0a69ffefc91f7ad6862bc01078ef4fb8823af75
context_sha256: e684ad81fc2f55b9ffe14442ffd5fafe2d207009a0d445860d934823358d8284
generated_at: 2026-12-14T10:02:23.000253+00:00
=======
generated_at: 2026-12-19T06:00:47.037978+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# package.json

## Purpose
<<<<<<< HEAD
npm manifest for `poc-shop-backend` (v3.0.0, AGPL-3.0-or-later), a TypeScript backend that runs on Node. Its entry point is `src/main.ts`. It defines the project's scripts for running, testing, contract checking, code generation, database and ops tasks, and docs. It also declares the dependencies.

## Key elements
- **Run scripts**: `dev` (`tsx watch src/main.ts`), `dev:docker` (nodemon with legacy watch), `start` (`node --import tsx src/main.ts`), and `debug` (`tsx --inspect-brk`). Worker variants (`dev:worker`, `dev:worker:heavy`, `dev:worker:docker`) run `src/worker.ts`. The heavy worker sets `NODE_WORKER_ROLE=heavy` and `NODE_WORKER_PORT=3011`.
- **E2E and demo**: `e2e:serve`, `e2e:worker` and `e2e:worker:heavy` set `NODE_E2E_RUN=1`. `e2e:live` runs `scenarios/run-live.ts`. `demo` runs `scenarios/run-server.ts`. `scenario:apply` and `scenario:apply:reset` run `scenarios/apply.ts`.
- **`host`**: clears the DB URI and Redis URL and points Mongo and Redis at `127.0.0.1`, then forwards to `npm run <script>`.
- **Quality gates**: `ts-check`, `lint` (ESLint with zero warnings allowed), `prettier:check` and `prettier:fix`. OpenAPI and AsyncAPI linting use Spectral (`lint:openapi*`) and a validator script (`lint:asyncapi*`).
- **`check`**: chains artifact-freshness, AsyncAPI breaking-change, spec-identity and docs-reference checks, plus three dependency-cruiser runs.
- **Aggregates**: `complete`, `complete:static`, `complete:static:gates`, `complete:fix`, `complete:manual` and `complete:light:*` combine the gates above with the test suites.
- **Codegen**:
  - `regenerate`, `check:generated`, and `contracts:bundle` rebuild or verify generated artifacts.
  - `gen:api` runs orval and several generators into `api.generated/`.
  - `gen:asyncapi` generates AsyncAPI types into a generated types file under `src/types/`.
  - `gen:permission-vocabulary` generates the permission vocabulary.
- **Tests**: `test` runs unit, cross-cutting, integration, contract and fuzz suites through `scripts/testing/run-suite.ts`. Other scripts cover cookie-session mode (`NODE_SESSION_MODE=cookie`), the Prism smoke test, and the replicas, broker, storage and zammad Jest configs. Mutation testing (Stryker) and audit scripts (knip, jscpd, shallow-module, tier-parity, test-honesty) are also defined.
- **Ops and infra**: `db:sync`, `db:sync-media`, `db:bootstrap`, `deploy:setup`, `job`, `tool`, `setup`, `scaffold:module`, and `bench` (k6 via a container). The `compose*` scripts use `${CONTAINER_ENGINE:-podman}`. There are also drill scripts under `docker/` and `k8s/rig.sh`, and VitePress docs scripts (`docs:*`).
- **Lifecycle hooks**: `postinstall` runs `scripts/regenerate-artifacts.ts --install`. `prepare` runs `husky`.
- **Dependencies**: runtime dependencies include the AWS S3 client, CASL (`@casl/ability`, `@casl/mongoose`), an OpenTelemetry stack (API, core, OTLP HTTP trace exporter, sdk-node, Express/HTTP/Mongoose/Redis instrumentations), `altcha-lib`, `amqplib`, `bowser`, `cookie-parser`, `cors` and `csv-stringify`. The listing is truncated here. Dev dependencies cover Jest (with SWC and ts-jest), Stryker, ESLint with plugins, Prettier, TypeScript ~6.0, Spectral, Redocly, Prism, orval, AsyncAPI tooling, dependency-cruiser, knip, jscpd, husky, commitlint, lint-staged, and VitePress.

## Relationships
- `src/app.ts`, `src/app/*` (routes, security, error handling, request context, static assets, telemetry) and `src/infrastructure/runtime/server-lifecycle.ts` make up the server application that the `dev`, `start` and `debug` scripts launch. They use packages declared here, such as `cors`, `cookie-parser` and the OpenTelemetry packages.
- `src/infrastructure/runtime/otel-sdk.ts` and its test `tests/unit/infrastructure/runtime/otel-sdk.test.ts` correspond to the `@opentelemetry/*` dependencies.
- `src/modules/account/session/device-label.ts` corresponds to `bowser`. `src/infrastructure/adapters/image.ts` has no declared counterpart in the visible dependency list.
- `scenarios/flows/loopback.ts`, `scenarios/support/demo.ts` and `scenarios/support/doubles/payments/levers.ts` belong to the `scenarios/` tooling that the `demo`, `e2e:live` and `scenario:apply` scripts drive.

## Notes
- Most scripts run through `tsx`, so the app runs from TypeScript sources without a build step.
- `postinstall` regenerates artifacts on every install. `check:generated` and `check` both verify that generated artifacts are fresh.
- `bench` and `compose*` default to Podman unless `CONTAINER_ENGINE` is set.
- `test:contract:cookie` and `test:journeys:cookie` run the same suites with `NODE_SESSION_MODE=cookie`.
=======

The npm manifest for `boilerplate-node-api-mongodb-mongoose` (v3.0.0, AGPL-3.0-or-later). It declares the entry point (`src/main.ts`), a large catalogue of npm scripts that drive development, testing, contract and architecture checks, code generation, database tooling and deployment drills, and the dependency sets for a TypeScript Node API built on Express, MongoDB/Mongoose, Redis and OpenTelemetry.

## Key elements

- **Entry point**: `main` is `src/main.ts`. The code runs through `tsx` (`start` is `node --import tsx src/main.ts`) rather than a compiled build.
- **Run and dev scripts**:
  - `dev`, `dev:docker`, `dev:worker`, `dev:worker:heavy` and `dev:worker:docker` run the API and the worker (`src/worker.ts`), including a "heavy" worker role on port 3011.
  - `debug` runs with `--inspect-brk`.
  - `host` overrides DB and Redis environment variables to point at 127.0.0.1.
- **E2E and demo scripts**: `e2e:serve`, `e2e:live`, `e2e:worker` and `e2e:worker:heavy` set `NODE_E2E_RUN=1`. `demo` runs `scenarios/run-server.ts`.
- **Quality gates**:
  - `lint` runs ESLint with `--max-warnings 0`. `prettier:check` and `ts-check` cover formatting and type checking.
  - `lint:openapi*` and `lint:asyncapi*` run Spectral and custom validators against the OpenAPI and AsyncAPI specs.
  - `check:*` scripts cover contracts, spec pairing, docs links, architecture (dependency-cruiser), workflows, expiry and unpushed work. `verify:consistency` chains them.
- **Codegen**: `regenerate`, `gen:api` (Orval plus several generators, writing to `api.generated/`), `gen:asyncapi` (generates AsyncAPI types into a `.generated.ts` file under `src/types/`), `gen:permission-vocabulary`, `contracts:bundle` and `sync:frontend`.
- **Tests**:
  - `test` chains the unit, cross-cutting, integration, contract and fuzz suites, each run via `scripts/testing/run-suite.ts`.
  - Cookie-session variants set `NODE_SESSION_MODE=cookie`.
  - Extra Jest configs cover replicas, broker and storage.
  - `test:prism` runs a Prism smoke test.
  - Mutation testing (Stryker) is split into `mutation`, `mutation:full`, `mutation:check` and `mutation:pull`.
- **Audits**: `audit:*` scripts cover shallow modules, unused code (knip), duplicates (jscpd), clean checks, tier parity and test-honesty candidates.
- **Ops and data**: `db:sync`, `db:sync-media`, `db:bootstrap`, `deploy:setup`, `scenario:apply`, `job`, `tool` and `scaffold:module`. Compose wrappers use `${CONTAINER_ENGINE:-podman}`. Drill scripts (`backup:drill`, `dependency:drill`, `deploy:drill`, `k8s:rig`) run shell scripts. `bench` runs k6 in a container.
- **Aggregates**: `complete`, `complete:static`, `complete:fix`, `complete:light:*` and `complete:manual` combine the lint, check and test gates.
- **Docs**: `docs:dev`, `docs:build` and `docs:preview` use VitePress.
- **Lifecycle hooks**: `postinstall` runs `scripts/regenerate-artifacts.ts --install`. `prepare` runs `husky`.
- **Dependencies**: the visible runtime dependencies include `@aws-sdk/client-s3`, `@casl/ability`, `@casl/mongoose`, `@guebbit/js-toolkit` and a set of OpenTelemetry packages (API, core, OTLP HTTP trace exporter, SDK, resources, and Express, HTTP, Mongoose and Redis instrumentations). The list is cut off in the provided content.
- **devDependencies**: Jest 30, `ts-jest`, SWC, Stryker, ESLint 10 with several plugins, Prettier, TypeScript ~6.0, Orval, AsyncAPI tooling, Spectral, Redocly, Prism, dependency-cruiser, knip, jscpd, commitlint, husky, lint-staged, `mongodb-memory-server`, supertest and VitePress.

## Relationships

The listed neighbors (`src/app.ts`, `src/app/*`, `src/infrastructure/runtime/otel-sdk.ts`, `server-lifecycle.ts`, `src/infrastructure/adapters/image.ts` and others) are not referenced by path in the visible manifest. They relate through the packages declared here:

- The OpenTelemetry packages, plus the `otel-sdk.test.ts` unit test under Jest, match the telemetry and runtime files (`src/app/telemetry.ts`, `src/infrastructure/runtime/otel-sdk.ts`).
- Express and its type packages match the `src/app/*` files and `src/app.ts`.
- `scenarios/support/demo.ts` falls under the `scenarios/` directory used by the `demo`, `e2e:live` and `scenario:apply` scripts.
- The unit test is run through `test:unit`.

## Notes

- The manifest has no `"type"` field and no compile step. TypeScript is executed directly with `tsx`, and `tsc` is used only for `--noEmit` type checking.
- `postinstall` regenerates artifacts on every install, and `prepare` installs husky hooks.
- `host` uses `cross-env` to blank `NODE_DB_URI` and `NODE_REDIS_URL` and to set the Mongo and Redis hosts to 127.0.0.1, then forwards to `npm run`. For example, `npm run host dev` runs the API against local services.
- Container commands default to Podman and can be switched with `CONTAINER_ENGINE`.
- `typescript` is pinned to `~6.0.0` and `@stoplight/spectral-rulesets` to an exact `1.22.7`. The other visible dependencies use caret ranges.
>>>>>>> core
