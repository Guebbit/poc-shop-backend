---
source: src/infrastructure/adapters/log-scrub.ts
generated_at: 2026-12-19T10:56:10.115814+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/log-scrub.ts

## Purpose
Decides what part of an error or message text may reach a log line or a span. It holds the sensitive-key name list, error scrubbing for known error classes, and regex masks for addresses and credential shapes in free text, which redaction by key name never reads. The log line and the span share it. The masks are pinned by `shared/cases/log-redaction.cases.yaml`, which the PHP twin also runs. The expressions themselves are not shared between the two backends.

## Key elements
- `redactionRules`: the lists loaded at import from `shared/rules/log-redaction.yaml` via `loadSharedRules('log-redaction', logRedactionSchema)`. A malformed file fails the boot.
- `SENSITIVE_FIELDS`: a `Set` of exact sensitive field names. It is the YAML `sensitiveFields` plus the names of all cookies marked `secret` in `cookieData`. It is exported so the tests can assert every entry.
- `SENSITIVE_KEY_FRAGMENTS`: substrings that make a key sensitive wherever they appear, taken from the YAML. It is exported for the same reason. `code` and broad `code|key|link` patterns are deliberately excluded.
- `normalizeKey(key)`: lowercases and drops `_` and `-`, so camelCase, snake_case and kebab-case spellings compare equal.
- `isSensitiveKey(normalized)`: true for an exact match against the normalised `SENSITIVE_FIELDS` or for a key containing any fragment.
- `scrubError(error)`: returns scrubbed fields for known classes, or `undefined` for any other error, in which case the caller keeps it whole.
  - Database errors (Mongo, Mongoose, BSON and similar) keep `name`, `code` and only the `    at ...` stack frames. The message is dropped because it quotes values.
  - Nodemailer-shaped errors (those with `command`, `responseCode` and `response`) keep `name`, `code`, `responseCode`, `command` and the message with the SMTP reply removed.
- `maskMessage(text, pseudonym)`: replaces emails, IPv6 and IPv4 addresses with `pseudonym(address.toLowerCase())`, so a masked message stays correlatable with the hashed `email` and `ip` fields.
- `maskCredentialShapes(text, marker)`: replaces the secret part of `sk_<8>_<43+>` API keys and `ses_<43+>` session ids with `marker` and keeps the prefix. It is unconditional and idempotent.

## Relationships
- `shared/rules/schemas/log-redaction.generated.schema.json`: the schema for the YAML rules. It is not imported here. The file validates through `src/infrastructure/config/shared-rules/log-redaction.ts` (`logRedactionSchema`) and `src/infrastructure/config/shared-rules/load.ts` (`loadSharedRules`).
- `src/infrastructure/adapters/logger.ts`: imports this module. `tests/unit/infrastructure/adapters/logger.test.ts` asserts the exported lists entry by entry.
- `src/infrastructure/runtime/otel-sdk.ts`: imports this module before the instrumentations patch, which is why winston must not be loaded here.
- `src/app/error-handling.ts`: a neighbor in the dependency graph. This file does not say how it is used there.
- `tests/unit/scripts/contracts/authorization-bundle.test.ts`: a graph neighbor. This file does not say how the two relate.

## Notes
- Use relative imports only. `logger.ts` imports this module, and it sits on jest `globalSetup`'s chain.
- Nothing here may load winston.
- Secret cookie names come from `cookieData`, imported from `../http/cookies.generated`.
- Database errors are matched by `name`, and the prototype chain's constructor names are checked too, not by `instanceof`. Transitive `mongodb` and `bson` copies could make `instanceof` return false.
- The address regex uses one combined pass so that no address is matched twice.
  - Email: the domain's first label may not be `<digits>x`, so a retina-suffix name such as `logo@2x.png` stays.
  - IPv6: it needs a `::` or all eight groups, so a clock time such as `12:30:45` stays.
  - IPv4: octets must be 0–255, so `999.1.1.1` stays.
- `maskCredentialShapes` has no word boundary, so a key glued to other text is still masked. It also masks any word ending in `ses_` followed by 43 or more matching characters. UUIDs and ObjectIds are too short to match.
- `NODE_LOG_PERSONAL_FIELDS=plain` does not turn off credential-shape masking.
