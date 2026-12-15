---
source: scenarios/run-server.ts
generated_at: 2026-12-14T10:07:23.666856+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/run-server.ts

## Purpose
Entry point for the demo profile (`npm run demo`): boots the real API against an in-memory MongoDB, seeds it from the default scenario, and serves on `NODE_PORT`. It needs no Docker, Redis, or broker (cache and queue run `disabled`). The paired frontend's dev server and e2e suite run against it instead of a hand-written mock. It hands `createApp` an extension (`./support/demo`) that mounts the control surface and builds the first scenario before listening.

## Key elements
- **Side-effect imports (order matters)**: `./support/development-doubles` loads `.env` and registers the doubles. `@infrastructure/runtime/mongoose-boot` must load before any model, because Mongoose defaults are read at schema build.
- `DOTENV`: `.env` parsed in isolation with `parseEnv`, with no `process.env` write. It is empty if there is no `.env`.
- `shellValue(key)`: returns a variable's value only if the shell set it. A value equal to `.env`'s own value is treated as unset, so a copied `.env-example` does not count as a shell choice.
- `REQUIRED_DEFAULTS`: fallback environment values so a bare checkout (e.g. a CI runner) boots. They include:
  - throwaway token secrets and encryption keys;
  - the loopback `NODE_HOST` (`127.0.0.1`);
  - a known payment-webhook secret;
  - the SMTP sender;
  - legal and operator details (country, name, address, VAT rates);
  - `NODE_CORS_ORIGIN`, which prefers `.env`'s value and otherwise allows localhost ports 8080 and 8085;
  - the spread of `DEMO_BANK_TRANSFER`.
- `FORCED_ABSENT`: Redis and RabbitMQ URL, host, and port keys, forced to `''`.
- `FORCED_MAIL_TRANSPORT`: `'outbox'`, always applied, so `GET /__test/emails` works.
- `waitUntilListening(port)`: polls `GET /` every 100 ms for up to 60 s, then throws. A response means seeding is done, because `createApp().start()` seeds before listening.
- Boot sequence: `startEphemeralMongo({ startInProcess: startInProcessMongod })`, then SIGTERM/SIGINT handlers that call `mongo.stop()` and exit 0. It then calls `installEnvironment({...})` with the shell-over-default values, the forced-absent keys, `SCRIPTED_RATE_LIMITS` (shell value wins), and the forced mail transport. The visible part ends at a comment about always using the `demo` database.

## Relationships
- `./support/development-doubles`: imported first for its side effects. It loads `.env` into `process.env`, which `shellValue` then reads.
- `@infrastructure/runtime/mongoose-boot`: imported for its side effects before any model loads.
- `@infrastructure/config/store`: `installEnvironment` writes the computed environment into the config store, which reads `process.env` only once. `currentEnvironment` is also imported.
- `./support/ephemeral-mongo` and `./support/ephemeral-mongod`: `startEphemeralMongo` picks the Mongo source, and `startInProcessMongod` is passed in as the in-process starter. `NODE_TEST_MONGO_URI` switches to an external Mongo.
- `./rate-limits`: supplies `DEMO_BANK_TRANSFER` (merged into the defaults) and `SCRIPTED_RATE_LIMITS` (relaxed limits for the e2e suite and seeder).
- `./support/demo-clock`: `installDemoClock` and `registerDemoClock` are imported. Their use is not visible in the shown portion.
- `src/infrastructure/adapters/logger.ts`: listed as a graph neighbor, but no use is visible in the shown portion.

## Notes
- The shell value wins over the defaults only for keys set by the shell. The `.env` file's own values do not count, except for `NODE_CORS_ORIGIN`.
- External services are blanked to `''` rather than deleted. `dotenv` never overrides a key that is already present, so an empty string is what sticks.
- `NODE_HOST` defaults to loopback because the tokens use public secrets and the control surface can wipe the database. Override it with `NODE_HOST=0.0.0.0` only deliberately.
- Several instances can run side by side with different `NODE_PORT` values. Each in-memory instance owns its own Mongo. Instances sharing an external `NODE_TEST_MONGO_URI` share one database.
- Stopping via signal matters: an in-memory instance leaves roughly 200 MB in the temp dir if `stop()` is not called.
