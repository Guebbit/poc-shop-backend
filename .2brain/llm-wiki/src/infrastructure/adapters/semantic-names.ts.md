---
source: src/infrastructure/adapters/semantic-names.ts
source_sha256: 19bed8abd7bdf4330938ebc392511e4d9fadb3b4608b3fddce3b70944e8adc7f
context_sha256: fad688512892766cfda1dcb085564aa8d4de2d3195360ae813af6f672af37c20
generated_at: 2026-12-14T10:52:36.744723+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/semantic-names.ts

## Purpose
Translates the camelCase field names used in code for structured logging (`actorUserId`, `statusCode`) into OpenTelemetry semantic-convention names (`user.id`, `http.response.status_code`) just before a log line is written. Collectors such as Loki or a SIEM therefore receive standard names, and dashboards or alerts built on the standard work unchanged.

## Key elements
- **`SEMANTIC_LOG_NAMES`**: exported read-only map from code field name to log-line name. It is not defined here: it is re-exported from `./semantic-log-names.generated` (`semanticLogNameData`), and the source data lives in `shared/rules/semantic-log-names.yaml`. Standard OTel names are used where they exist, and `app.*` where they don't. `traceId` and `spanId` map to `trace_id` and `span_id`.
- **`toSemanticNames(record)`**: exported function. It returns a new record with renamed top-level keys and untouched values. Special cases:
  - `error` (when not `undefined`) is expanded through `exceptionAttributes`.
  - `actorRole` becomes `user.roles` as a one-element array `[value]`.
  - Any other key is looked up in `SEMANTIC_LOG_NAMES`, falling back to the original key.
- **`exceptionAttributes(error)`**: internal helper that maps an `error` value to `exception.*` attributes.
  - A non-plain-object value becomes `exception.message: String(error)`.
  - For an object, `name`, `message`, `stack` and `cause` map to `exception.type`, `exception.message`, `exception.stacktrace` and `exception.cause`.
  - A plain-object `frame` maps to `code.filepath`, `code.lineno` and, if present, `code.function`.
  - Any remaining properties are collected under `exception.details`.
  - Absent properties are omitted.

## Relationships
- Imports `isPlainObject` from `../object-guards` to detect object-shaped errors and frames.
- `logger.ts` is a neighbor in the same adapters folder. The module comment says `logger.ts` is on jest's `globalSetup` import chain, which is why this file uses relative imports only. It is applied to a record "after redaction".
- Covered by `tests/unit/infrastructure/adapters/semantic-names.test.ts`.

## Notes
- Use relative imports only in this file (no path aliases), because of the `globalSetup` import chain.
- Renaming is top level only. Nested objects such as `metadata` and `error.cause` keep the call site's own shape.
- The doc comment says a field is left alone when its target name is already taken. The loop itself has no collision check: it assigns each key in order, so a later key mapping to the same target name overwrites the earlier one.
- To change the mapping table, edit the YAML source rather than this file. The generated module is produced from it.
- Docs: `docs/operate/winston.md#field-names-in-the-log-line`.
