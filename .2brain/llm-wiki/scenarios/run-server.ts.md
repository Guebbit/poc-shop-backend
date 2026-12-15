---
source: scenarios/run-server.ts
generated_at: 2026-12-15T05:53:24.492879+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/run-server.ts

## Purpose
Entry script for the demo profile (`npm run demo`). It boots the real API against an in-memory MongoDB, seeds it from the default scenario (`shop`, else `furnished`, else `blank`), and serves on `NODE_PORT`. Cache and queue run `disabled`, so it needs no Docker, Redis or broker. The paired frontend's dev server and e2e suite run against it in place of a hand-written mock.

## Key elements
- **`DOTENV`**: `.env` parsed in isolation with `util.parseEnv`. It never writes to `process.env`, and it is `{}` if there is no `.env`.
- **`shellValue(key)`**: returns a variable only if the shell set it. A value equal to the `.env` value counts as unset, because `development-doubles` has already loaded `.env` into `process.env`.
- **`REQUIRED_DEFAULTS`**: fallback environment for a bare checkout. It holds:
  - the `NODE_ENV` and loopback `NODE_HOST` defaults;
  - throwaway token secrets;
  - PII, TOTP and webhook-secret encryption keys;
  - a known payment webhook secret;
  - SMTP sender and legal/operator/VAT settings;
  - `NODE_CORS_ORIGIN` (the `.env` value, else ports 8080 and 8085);
  - the spread `DEMO_BANK_TRANSFER`.
- **`FORCED_ABSENT`**: Redis and RabbitMQ variables, set to `''` rather than deleted, because `dotenv` never overrides a key that is already present.
- **`FORCED_MAIL_TRANSPORT`**: always `'outbox'`, so `GET /__test/emails` can read mail.
- **`waitUntilListening(port)`**: polls `GET /` every 100 ms for up to 60 s. A success means seeding is finished, because `createApp().start()` seeds before it listens.
- **Boot chain**: `startEphemeralMongo({ startInProcess: startInProcessMongod })` runs first. It then registers SIGTERM/SIGINT handlers that call `mongo.stop()` (logging any failure) and exit 0. After that it calls `installEnvironment` with the merged values: `REQUIRED_DEFAULTS`, `FORCED_ABSENT`, `SCRIPTED_RATE_LIMITS` and the forced mail transport. For each default and rate-limit key, a shell value wins.

## Relationships
- `./support/development-doubles`: imported first. It loads `.env` and registers the doubles that `shellValue` relies on.
- `@infrastructure/runtime/mongoose-boot`: imported before any model loads, since Mongoose defaults are read at schema build.
- `@infrastructure/config/store`: provides `installEnvironment` and `currentEnvironment`. The config store reads `process.env` once, so the script installs its values explicitly.
- `./support/ephemeral-mongo` and `./support/ephemeral-mongod`: `startEphemeralMongo` provides the Mongo handle and `startInProcessMongod` is the in-process starter. With `NODE_TEST_MONGO_URI` set, an external Mongo is used instead and `stop()` does nothing.
- `./support/demo-clock`: `installDemoClock` and `registerDemoClock` are imported. The visible part of the file does not show where they are used.
- `./rate-limits`: `SCRIPTED_RATE_LIMITS` loosens the rate limits, and `DEMO_BANK_TRANSFER` is merged into the defaults.
- `src/infrastructure/adapters/logger.ts` is listed as a neighbor, but no import of it appears in the visible part of the file.
- Per the header comment, it hands `createApp` an extension (`./support/demo`) that mounts the control surface and builds the first scenario before listening. Nothing under `src/` knows about this extension.

## Notes
- Don't `import 'dotenv/config'` here. It would load `.env`'s real rate limits and token secrets, which this profile overrides on purpose.
- `NODE_HOST` defaults to `127.0.0.1`, because the tokens use a public secret and the control surface can wipe the database.
- Several in-memory instances can run side by side (for example `NODE_PORT=3101 npm run demo`), each with its own Mongo. Instances sharing one external `NODE_TEST_MONGO_URI` share a single database.
- The signal handlers matter because an in-memory instance's data directory is about 200 MB and survives a plain process kill.
- The script uses the `demo` database name for every Mongo source, so an external Mongo persists across restarts.
