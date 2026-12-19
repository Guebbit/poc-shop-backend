---
source: package.json
generated_at: 2026-12-19T10:34:27.587065+00:00
model: claude-code:claude-sonnet-5-5
---

# package.json

## Purpose
npm manifest for `poc-shop-backend` (v3.0.0, AGPL-3.0-or-later). It sets the entry point (`src/main.ts`) and defines the scripts for developing, running, testing, linting, generating contracts and artifacts, and operating the backend. It also declares the dependencies. The project is TypeScript run directly through `tsx`.

## Key elements
- **Entry/run scripts**: `start` (`node --import tsx src/main.ts`), `dev` (`tsx watch`), `dev:docker` (nodemon with legacy watch), `debug` (`--inspect-brk`). Separate worker variants run `src/worker.ts`, including a `heavy` role set through `NODE_WORKER_ROLE` and `NODE_WORKER_PORT=3011`.
- **E2E and demo**: `e2e:serve`, `e2e:live`, `e2e:worker*` (all set `NODE_E2E_RUN=1`) and `demo` (`scenarios/run-server.ts`).
- **Static checks**: `ts-check`, `lint` (zero warnings allowed), `prettier:*`, OpenAPI and AsyncAPI linting through Spectral and custom validators, and `check:architecture` (dependency-cruiser over `src`, `tests`, `src/modules`, and the contract bundler).
- **Consistency gates**: `verify:consistency` chains `check:contracts`, `check:pairing`, `check:docs-links`, `check:architecture`, `check:workflows`, `check:expiry` and `check:unpushed`.
- **Code generation**: `regenerate`, `gen:api` (orval plus generated error-code, request-content-type, upload-type, redirect-query and permission-vocabulary files in `api.generated/`), `gen:asyncapi`, `contracts:bundle`, `sync:frontend`.
- **Testing**: `test` runs unit, cross-cutting, integration, contract and fuzz suites through `scripts/testing/run-suite.ts`. Others cover cookie-session mode, Prism smoke tests, replicas, broker, storage, Zammad, mutation testing (Stryker) and k6 load tests (`bench`).
- **Audit**: `audit:unused` (knip), `audit:duplicates` (jscpd), plus shallow-candidate, tier-parity and test-honesty audits.
- **Ops/DB**: `setup`, `db:sync`, `db:sync-media`, `db:bootstrap`, `scenario:apply[:reset]`, `deploy:setup`, `job`, `tool`, the `compose*` scripts (podman by default), the `*:drill` scripts, `k8s:rig`.
- **Docs**: `docs:dev`, `docs:build` and `docs:preview` (VitePress).
- **Aggregate gates**: `complete`, `complete:static`, `complete:fix`, `complete:light:*`, `complete:manual`.
- **Lifecycle hooks**: `postinstall` runs `scripts/regenerate-artifacts.ts --install`. `prepare` runs `husky`.
- **Dependencies**: the visible runtime dependencies include the AWS S3 client, CASL (`@casl/ability`, `@casl/mongoose`), `@guebbit/js-toolkit` and OpenTelemetry packages (api, core, OTLP HTTP trace exporter, express and http instrumentation). The visible dev tooling includes Jest 30, Stryker, ESLint 10, TypeScript ~6.0, orval, Spectral, AsyncAPI tooling, dependency-cruiser, knip, husky, commitlint and VitePress.

## Relationships
- `src/app.ts` and `src/app/*` (routes, security, telemetry, error handling, request context, static assets) make up the application code that runs under the `src/main.ts` entry named in this file. `src/infrastructure/runtime/otel-sdk.ts` and `server-lifecycle.ts` are runtime code in the same project. Their libraries (Express types, OpenTelemetry, and so on) come from the dependencies declared here.
- `src/infrastructure/runtime/otel-sdk.ts` and its test `tests/unit/infrastructure/runtime/otel-sdk.test.ts` rely on the declared OpenTelemetry packages and on Jest.
- `scenarios/flows/loopback.ts` and `scenarios/support/*` belong to the scenario tooling behind `demo`, `e2e:live`, `scenario:apply` and `scenarios/run-*.ts`.
- `src/infrastructure/adapters/image.ts` and `src/modules/account/session/device-label.ts` use packages declared here. I can't tell which ones from this file.

## Notes
- `postinstall` regenerates artifacts on every `npm install`, so installation is not purely a download step.
- `host` prefixes `npm run` with env overrides. It clears `NODE_DB_URI` and `NODE_REDIS_URL` and points Mongo and Redis at `127.0.0.1`. Use it as `npm run host <script>`.
- `bench` runs k6 in a container, with `podman` as the default engine, and takes the script name and target path as positional arguments.
- `NODE_SESSION_MODE=cookie` switches the contract and journey test variants to cookie sessions.
- `complete` is the full gate: static checks, docs build and all tests. `complete:light:gates` skips the docs build and the integration, contract and fuzz suites.
