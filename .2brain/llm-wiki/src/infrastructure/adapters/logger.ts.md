---
source: src/infrastructure/adapters/logger.ts
source_sha256: 121c31c0365b0cd6a341a5ed078414ff1ffa3a1102cfc415f72a53828842c95e
context_sha256: e256b3dac9d047157ee7ed6db0f656cc8d7ab09c227aade54a033e4c61e2b420
generated_at: 2026-12-14T10:50:20.230387+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/logger.ts

## Purpose
Structured logging built on Winston. It defines the narrow `Logger` port that the rest of the codebase depends on, in place of Winston directly. It also holds the redaction logic that scrubs credentials and personal data from log records before they reach a transport. Its module doc points to `docs/operate/winston.md#two-log-streams`.

## Key elements
- `LogFields`: type alias for a structured log object, `Record<string, unknown>`.
- `Logger` (interface): the logging port.
  - `debug`, `info`, `warn` and `error` take either a string or a `LogFields` object, plus optional `meta`.
  - `log(level, message, meta?)` takes the level as an explicit argument. `audit.ts` uses it to pick the level per event.
  - Any `meta` is redacted before it is written.
- `PERSONAL_FIELDS`: set of personal-data field names, built from `redactionRules.personalFields`. It is deliberately separate from the credential list in `log-scrub.ts`.
- `resolvePersonalFieldMode()`: returns `NODE_LOG_PERSONAL_FIELDS` from `loggingConfig()`.
  - The modes are `hash` (the default), `redact` and `plain`.
  - An unrecognised value is rejected at boot by the config slice. It does not fall back.
- `redactSensitiveFields(input, ancestors?)`: recursive deep copy that:
  - replaces credential keys with `[REDACTED]`;
  - masks credential shapes inside strings;
  - applies the personal-field mode to personal fields.
- `redactCredentials(input)`: the same walk with personal fields left alone. It is meant for stores like the audit row that keep `ip` readable but must never hold a secret.
- Internal helpers:
  - `redactWalk` and `redactEntries` do the shared recursion.
  - `applyPersonalFieldMode` turns a value into the keyed digest (`correlationDigest`), `[REDACTED]`, or the plain value.
  - `maskText` masks credential shapes, and also emails and IPs unless the mode is `plain`.
  - `identifyingFields` keeps `code`, `errno`, `syscall` and `status` (strings or numbers only) from an error.
- Error serialisation: the visible code refers to `serializeError`, `restoreSplatError` and a Winston format/transport pipeline. Their definitions are not in the visible portion of the file.

## Relationships
- Imports Winston and `node:os`'s `hostname`.
- Local helpers:
  - `./top-app-frame` supplies `topAppFrame`, the top app frame kept as `frame` when the stack is omitted.
  - `./semantic-names` supplies `toSemanticNames`.
  - `./log-scrub` supplies `isSensitiveKey`, `maskCredentialShapes`, `maskMessage`, `normalizeKey`, `redactionRules` and `scrubError`.
- `../runtime/config` supplies `isRelaxedEnvironment`, `loggingConfig` and `PERSONAL_FIELD_MODES`.
- `../security/pseudonymise` supplies `correlationDigest`, the keyed HMAC used for hashing.
- `../observability/span-context` supplies `getActiveSpanContext`.
- `scenarios/support/ephemeral-mongo.ts` is on this file's import chain, per the file's own comment, and that chain is loaded outside jest's normal module resolution. Other scenario, k8s and script neighbours (`scenarios/*`, `k8s/drill.ts`, `scripts/*`) are related through the dependency graph. The visible code does not show how they use it.

## Notes
- The import of `./top-app-frame` is relative on purpose. This file is loaded outside jest's normal module resolution, where the `@infrastructure` alias fails at runtime. Keep imports on this chain relative.
- `PERSONAL_FIELDS` and the credential list are kept apart on purpose. Credentials are only ever replaced, never hashed and kept. A credential key always wins if a name is on both lists.
- Redaction returns copies and never mutates the caller's objects.
- Cycles are replaced with `[Circular]`. Only the current path counts, so an object reached twice by different routes is not treated as circular.
- Error fields are non-enumerable, so the walk serialises any `Error` first. This applies even to errors nested in objects or arrays.
- Hashed values are keyed and truncated to 12 hex characters, with an `hmac:` prefix. The comment says this is for log correlation, not a security boundary.
- Only a string value under a personal-field key gets the mode treatment. A nested object under such a key is walked normally.
