---
source: scripts/ops/reencrypt.ts
source_sha256: eb582d51c7b8736f823191c7a5f70cdf19fe4b2d1a69cfb3436073442fda74c4
context_sha256: 0fba0a4c533e581e5c8c5dc7b9b3add51d5e5cea4640cfeefc5c3917dab65d20
generated_at: 2026-12-14T10:27:46.640278+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/ops/reencrypt.ts

## Purpose
A manually run ops script (`npm run tool -- reencrypt`) that re-encrypts every stored secret onto the newest key of its ring. A key rotation prepends a new key and keeps the old one so existing rows still decrypt. Nothing else migrates those rows, so this script must run after the rotation deploy before the old key entry can be dropped. It is not scheduled, because a rotation is an event rather than a cadence.

## Key elements
- `dryRun`: true when invoked with `--dry-run`. In this mode nothing is written, but every value is decrypted. It reports counts per field and key label, lists unreadable values (field and document id, never the value), and exits 1.
- `walks`: the `reencrypt` function of each enabled module that defines one, in registration order. The file names no module itself, so a removed module takes its walk with it.
- `runAll(remaining, total)`: runs the walks sequentially, so two never contend for the same collection. It folds each result into the total with `mergeReports`, starting from `emptyReport()`.
- `main()`: calls `startJob()`, runs all walks, then logs "Re-encryption finished." with `dryRun`, `rewritten`, `found` and `unreadable`. It sets the process exit code to 1 if any value was unreadable.
- Entry point: `void runScript(undefined, main, stopDatabase)`, with no job name.

## Relationships
- `scripts/cli.ts`: provides `hasFlag`, used to read `--dry-run`.
- `scripts/run-script.ts`: provides `runScript`, which wraps `main`, runs `stopDatabase` as cleanup, and reports failure through the process exit code.
- `src/modules.ts`: provides `enabledModules`, whose modules' optional `reencrypt` walks are collected.
- `src/infrastructure/security/reencrypt.ts`: provides `emptyReport`, `mergeReports` and the `ReencryptReport` type.
- `src/infrastructure/runtime/database.ts`: provides `startJob` (connect) and `stopDatabase` (cleanup).
- `src/infrastructure/runtime/mongoose-boot.ts`: imported for its side effects, before any model loads.
- `src/infrastructure/config/dotenv.ts`: imported first for its side effects, to load environment config.
- `src/infrastructure/adapters/logger.ts`: provides `logger`, used for the result summary.
- `tests/unit/scripts/ops/reencrypt.test.ts`: the unit test for this script.

## Notes
- It is safe to repeat. A value already on the newest key is not touched, so a second run writes nothing.
- Run `--dry-run` after a database restore. A database restored without the key its data was written under shows up as unreadable values and a non-zero exit.
- The `found` counts are logged as an array of `{ field, label, count }` rows rather than an object keyed by field. A field label such as `users.twoFactorMethods.secret` counts as a sensitive key name to the log redactor and would print as `[REDACTED]`.
- Import order matters. `dotenv` comes first, and `mongoose-boot` must load before any model because Mongoose defaults are read at schema build.
- Further background is in `docs/understand/security.md#database-credential-and-key-rotation`.
