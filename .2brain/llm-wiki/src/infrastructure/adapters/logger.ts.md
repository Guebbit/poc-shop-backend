---
source: src/infrastructure/adapters/logger.ts
generated_at: 2026-12-19T10:56:28.220418+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/logger.ts

## Purpose
Structured logging adapter built on winston. It defines the narrow `Logger` port the rest of the codebase depends on, and the redaction logic that scrubs credentials and personal data from log records before they reach a transport. The file's own header points to `docs/operate/winston.md#two-log-streams`.

## Key elements
- **`LogFields`**: type alias for `Record<string, unknown>`, the object form of a log call.
- **`Logger` interface**: the port other tiers use instead of winston. It has `debug`, `info`, `warn` and `error`, each taking `(input: string | LogFields, meta?)`. It also has `log(level, message, meta?)`, where the caller picks the level (the comments say `audit.ts` does this per event).
- **`PERSONAL_FIELDS`**: a `Set` built from `redactionRules.personalFields`. It is deliberately separate from the credential list in `log-scrub.ts`.
- **`resolvePersonalFieldMode()`**: returns `loggingConfig().NODE_LOG_PERSONAL_FIELDS`. The modes are `hash` (the default), `redact` and `plain`.
- **`redactSensitiveFields(input, ancestors?)`**: recursively copies a value. Sensitive keys become `[REDACTED]`, credential shapes inside strings are masked, and personal fields get the mode treatment. It is exported for unit tests.
- **`redactCredentials(input)`**: the same walk, but personal fields are left as they are. It is meant for stores such as the audit row that keep `ip` readable but must never hold secrets.
- **`redactWalk` / `redactEntries`** (internal): the shared walk.
  - Errors are serialised first, because their fields are non-enumerable.
  - Cycles become `[Circular]`.
  - Arrays are handled before objects.
  - Sensitive keys take priority over personal ones.
- **`maskText`** (internal): masks credential shapes always, then email and IP addresses unless the mode is `plain`.
- **`identifyingFields`** (internal): keeps only string or number values of `code`, `errno`, `syscall` and `status` from an error. These are put back after winston's error merge is undone by `restoreSplatError`.
- **Error serialisation** (the comment above `serializeError`, which is cut off in the visible text): known data-quoting classes such as database and SMTP errors keep only identifying fields. Other errors keep a masked message. The stack is omitted in production, but its top app frame stays as `frame`.

## Relationships
- **`./top-app-frame`**, **`./semantic-names`** and **`./log-scrub`** are imported. `log-scrub` supplies `isSensitiveKey`, `maskCredentialShapes`, `maskMessage`, `normalizeKey`, `redactionRules` and `scrubError`. `top-app-frame` supplies the `frame` field.
- **`../runtime/config`** supplies `loggingConfig`, `isRelaxedEnvironment` and `PERSONAL_FIELD_MODES`. An unrecognised mode value is refused at boot by that config slice.
- **`../security/pseudonymise`**: `correlationDigest` produces the keyed `hmac:`-prefixed hash.
- **`../observability/span-context`**: `getActiveSpanContext` is imported.
- **`scenarios/support/ephemeral-mongo.ts`**: the header comment says this file sits on `global-setup.ts`'s import chain via `ephemeral-mongo.ts`. That is why imports here are relative, not `@infrastructure` aliases.
- The other graph neighbors (`k8s/drill.ts`, the other `scenarios/*` files, the `scripts/*` files, and `MermaidDiagram.vue`) are linked through the dependency graph. The visible content does not show how each one uses the logger.

## Notes
- **Relative imports:** the imports are relative on purpose. The `@infrastructure` alias resolves under `tsc` and `eslint` but fails at jest's `globalSetup` runtime.
- **Hashing:** hashing is keyed (HMAC), not a bare SHA-256. Bare hashes of IPs and emails can be brute-forced. The digest is truncated to 12 hex characters, as a correlation aid rather than a security boundary.
- **Separate lists:** credential fields and personal fields are kept as separate sets. A credential must only ever be replaced, never hashed and kept.
- **Copies:** the redaction functions return copies. The inputs are often live request or domain objects, and mutating them would corrupt the request.
- **Personal fields:** the mode treatment applies only when the value is a string. A nested object under a personal-sounding key is still walked.
