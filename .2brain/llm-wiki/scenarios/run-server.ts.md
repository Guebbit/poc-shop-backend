---
source: scenarios/run-server.ts
generated_at: 2026-12-19T10:35:31.701057+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/run-server.ts

## Purpose
Entry point for the demo profile (`npm run demo`): boots the real API against an in-memory MongoDB, seeds it from the default scenario, and serves on `NODE_PORT`. It needs no Docker, Redis or broker, because cache and queue run `disabled`. The paired frontend's dev server and e2e suite run against it instead of a hand-written mock. It passes `createApp` an extension (`./support/demo`) that mounts the control surface and builds the first scenario before listening. Nothing under `src/` knows about that extension.

## Key elements
- **Side-effect imports (order matters)**: `./support/development-doubles` is first. It loads `.env` and registers the doubles. `@infrastructure/runtime/mongoose-boot` comes next and must load before any model, since Mongoose defaults are read at schema build.
- **`DOTENV`**: `.env` parsed in isolation with `util.parseEnv`, with no `process.env` write. It is `{}` when there is no `.env`.
- **`shellValue(key)`**: returns a variable's value only if the shell set it, meaning it differs from the `.env` value. A value copied from `.env-example` doesn't count as a shell choice.
- **`REQUIRED_DEFAULTS`**: fallback environment for a bare checkout. It includes:
  - loopback `NODE_HOST` and `NODE_ENV=development`;
  - throwaway token secrets and encryption keys;
  - a known payment webhook secret;
  - SMTP sender and legal/operator details required by `orders`, `invoicing`, `shop` and `products`;
  - `NODE_CORS_ORIGIN`, which takes `.env`'s value if set, else allows `localhost:8080` and `localhost:8085`;
  - `DEMO_BANK_TRANSFER`.
- **`FORCED_ABSENT`**: Redis and RabbitMQ URL/host/port keys, blanked to `''` rather than deleted. `dotenv` never overrides a key that is already present, so an empty string is what sticks.
- **`FORCED_MAIL_TRANSPORT`**: `'outbox'`, applied unconditionally as `NODE_MAIL_TRANSPORT`. The e2e suite reads reset tokens through `GET /__test/emails`.
- **`waitUntilListening(port)`**: polls `GET /` every 100 ms for up to 60 s. A response means the scenario is already seeded, because `createApp().start()` seeds before listening.
- **Boot sequence**: `startEphemeralMongo({ startInProcess: startInProcessMongod })` runs first. The `.then` handler then does the following:
  - registers `SIGTERM` and `SIGINT` handlers that call `mongo.stop()` and then `process.exit(0)`, so the temp data directory (about 200 MB) is removed;
  - calls `installEnvironment` with defaults, forced-absent keys, `SCRIPTED_RATE_LIMITS` and the forced mail transport. Shell values win via `shellValue`.

## Relationships
- `./support/development-doubles`: imported first for its side effects (`.env` loading, doubles). `shellValue` relies on what it left in `process.env`.
- `@infrastructure/runtime/mongoose-boot`: imported for its side effects, before any model loads.
- `@infrastructure/config/store`: `installEnvironment` writes the assembled environment. The store reads `process.env` only once, so a later write would be missed. `currentEnvironment` is also imported.
- `./support/ephemeral-mongo` and `./support/ephemeral-mongod`: `startEphemeralMongo` provides the Mongo handle (with `stop()`). `startInProcessMongod` is passed in as the in-memory implementation. `NODE_TEST_MONGO_URI` switches to an external Mongo.
- `./rate-limits`: supplies `SCRIPTED_RATE_LIMITS` (relaxed limits for e2e and the seeder) and `DEMO_BANK_TRANSFER`.
- `./support/demo-clock`: `installDemoClock` and `registerDemoClock` are imported. Their use is not visible in the shown portion.
- `src/infrastructure/adapters/logger.ts`: listed as a graph neighbor, but no use is visible in the shown portion.

## Notes
- The secrets in this file are public and hard-coded, and the control surface can wipe the database. That is why `NODE_HOST` defaults to `127.0.0.1`. Override it with `NODE_HOST=0.0.0.0` only on purpose.
- Several instances can run side by side (for example `NODE_PORT=3101 npm run demo`). In-memory instances each own their database. With `NODE_TEST_MONGO_URI`, they share one persistent database, so don't mix the two modes unintentionally.
- `NODE_ENV` is forced inside the script after imports, so the `NODE_ENV` loader in `src/app/development-doubles.ts` can't serve this profile.
- The database is always named `demo`, so the external-Mongo path persists across restarts.
