---
source: src/infrastructure/adapters/config.ts
source_sha256: b9376299a11db070ecc3a1bcfefe25a21fbb938f2790f1576d811ef76ddfe4d3
context_sha256: fae48c008baf86501cdf4776a1311a97650de9e171710e0c0f4a0865e76bbf4c
generated_at: 2026-12-14T10:47:16.984012+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/config.ts

## Purpose
Declares the configuration slices for the infrastructure adapters: mail, RabbitMQ, Redis, images/media storage, outbound requests, and the anti-abuse ladder. Each adapter gets its own slice via `defineConfig`, so an invalid value is reported under the name of the adapter it belongs to.

## Key elements
- `mailConfig` — slice `mail`: transport selector (`NODE_MAIL_TRANSPORT`, default `smtp`), SMTP host/port/TLS/credentials/sender, `NODE_SUPPORT_EMAIL` (required) and `NODE_E2E_RUN`. Its `check` does two things:
  - If `NODE_SMTP_HOST` is set, `NODE_SMTP_USER`, `NODE_SMTP_PASS` and `NODE_SMTP_SENDER` must also be set.
  - During an e2e run with the `smtp` transport, the host must be `localhost`, `127.0.0.1`, `::1` or `mailpit`.
- `supportEmail()` — returns `NODE_SUPPORT_EMAIL`, or throws `ConfigError` if it is unset.
- `MailConfig` — type of the parsed mail slice.
- `queueConfig` — slice `queue`: RabbitMQ URL/host/port/user/password/enabled flag, plus `NODE_QUEUE_MAX_ATTEMPTS` (default 5) and `NODE_QUEUE_RETRY_DELAY_SECONDS` (default 30).
- `redisConfig` — slice `redis`: URL/host/port/password, cache prefix and cache-enabled flag. The connection is shared by the cache and the rate limiter.
- `imageConfig` — slice `images`: pixel/dimension/thumbnail limits (defaults from `sharedDefaults.images`), public and quarantine paths, quarantine retention, and `NODE_MEDIA_DRIVER` (`local` or `s3`). The S3 endpoint, access key id and secret key are required only when the driver is `s3`. The bucket defaults to `media` and the region to `garage`.
- `outboundConfig` — slice `outbound`: `NODE_OUTBOUND_ALLOWED_PORTS` (CSV). Its `check` rejects any entry that is not an integer from 1 to 65535.
- `ALTCHA_SECRET_MIN_LENGTH` — 16, the minimum length of the ALTCHA HMAC secret.
- `antibotConfig` — slice `antibot`: provider selector (default `none`), email policy (`off`/`disposable`/`mx`), allow and deny lists, and ALTCHA and Turnstile credentials. Its `check` requires the selected provider's secrets: an ALTCHA secret of at least 16 characters, or a Turnstile site key and secret.

## Relationships
- Builds on `@infrastructure/config/define`, `fields` and `store`, plus the generated shared defaults (`sharedDefaults`).
- The adapters named in the graph (`src/infrastructure/adapters/antibot.ts`, `src/infrastructure/adapters/antibot-providers/altcha.ts`, `src/infrastructure/adapters/antibot-providers/turnstile.ts`, `src/infrastructure/adapters/antibot-providers/index.ts`, `src/infrastructure/adapters/cache.ts`, `src/infrastructure/adapters/image.ts`, `src/infrastructure/adapters/image-store.ts`) correspond to these slices. The file header says the antibot provider registry imports this file.
- `src/app/config.ts`, `src/app/config-routes.ts`, `src/app/jobs.ts` and `src/app/static-assets.ts` are in the app tier. The header says `src/app/config.ts` probes the antibot provider name at boot.
- `scenarios/support/demo.ts`, `scenarios/support/live-broker.ts`, `scenarios/support/live-guards.ts` and `scripts/db/sync-media.ts` are graph neighbors. The file itself shows no detail about how they use it.

## Notes
- `NODE_ANTIBOT_PROVIDER` is plain text here. The set of valid names lives in the provider registry, whose resolver refuses unknown names.
- `NODE_ENV=test` skips the boot check, so `supportEmail()` throws if a test suite never set the address.
- `keepsMediaLocal` reads the raw `NODE_MEDIA_DRIVER` (trimmed, lower-cased, unset means `local`) to decide whether to skip the S3 requirements.
- The `antibotConfig` check returns the names of the missing or invalid variables.
- `NODE_SUPPORT_EMAIL` lives here because the mailer reads it and infrastructure may not import a module.
- Docs: `docs/operate/configuration.md#who-owns-what`.
