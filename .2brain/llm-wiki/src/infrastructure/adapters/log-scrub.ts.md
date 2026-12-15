---
source: src/infrastructure/adapters/log-scrub.ts
source_sha256: c0dea6a82b15e48ce5acd41e4959c13fb61e27c98b1c5ab6ae00ba1fc14e46e9
context_sha256: baf349f055ffc8a8b136fe1b963f80a27d7c665cba261569dbc70f32003c1176
generated_at: 2026-12-14T10:50:00.396082+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/log-scrub.ts

## Purpose
Decides what of an error and of free message text may reach a log line or a span. Redaction by key name never reads message text, so this module also masks addresses and credential-shaped strings inside text, and reduces known error classes to identifying fields without their messages. It is shared by the logger and the span path, and imports only relative modules and nothing that loads winston.

## Key elements
- `redactionRules`: lists loaded from `shared/rules/log-redaction.yaml` through `loadSharedRules` and `logRedactionSchema`. A malformed file fails the boot.
- `SENSITIVE_FIELDS`: a `Set` of the YAML's `sensitiveFields` plus the names of every secret cookie from `cookies.generated`. It is exported so tests can assert each entry.
- `SENSITIVE_KEY_FRAGMENTS`: the YAML's `sensitiveKeyFragments`. A key is sensitive if it contains one of them. It is exported for the same reason.
- `normalizeKey(key)`: lowercases and drops `_` and `-`, so camelCase, snake_case and kebab-case spellings all compare equal.
- `isSensitiveKey(normalized)`: true on an exact match against the normalised `SENSITIVE_FIELDS`, or when the key contains a fragment.
- `scrubError(error)`: returns scrubbed fields for known error classes, otherwise `undefined` (the caller keeps the error whole).
  - Database errors (Mongo, Mongoose, BSON) are detected by `name` or by the prototype chain's constructor names, not `instanceof`. Only `name`, `code` and the `at ...` stack frames are kept.
  - Nodemailer-shaped errors (with `command`, `responseCode` and `response`) keep `name`, `code`, `responseCode`, `command` and the message with the SMTP reply removed.
- `maskMessage(text, pseudonym)`: replaces emails, IPv6 and IPv4 addresses in one regex pass. Each match is lowercased before the `pseudonym` callback is applied.
- `maskCredentialShapes(text, marker)`: replaces the secret part of `sk_<8 chars>_<43+ chars>` API keys and `ses_<43+ chars>` session ids with `marker`, keeping the prefix.

## Relationships
- `src/infrastructure/config/shared-rules/load.ts` and `log-redaction.ts` supply the loader and the schema that validate the redaction rules. The schema is checked against `shared/rules/schemas/log-redaction.generated.schema.json`.
- `src/infrastructure/adapters/logger.ts` imports this module. `src/infrastructure/runtime/span-scrub.ts` and `otel-sdk.ts` share it, which is why it must not load winston.
- `tests/unit/infrastructure/adapters/logger.test.ts` asserts each exported list entry.
- `docs/understand/defences/disclosure.md` documents the policy (the `#logs-and-telemetry` section).

## Notes
- The masks are pinned by a shared cases file (kinds `message`, `traceUrl`) that the PHP twin also runs. The regular expressions themselves are not shared, since each backend writes its own.
- `maskCredentialShapes` is unconditional: `NODE_LOG_PERSONAL_FIELDS=plain` does not disable it. It is idempotent.
- `code` is deliberately not a sensitive fragment, so debuggers can still read it. The design is a denylist, not an allowlist.
- The credential regex has no word boundary and `{43,}`, so a key glued to other text is still masked. A word ending in `ses_` followed by 43 or more matching characters will also be masked.
- The IPv6 pattern needs a `::` or all eight groups, so clock times like `12:30:45` are left alone. The email pattern skips retina-style `@2x.` suffixes.
