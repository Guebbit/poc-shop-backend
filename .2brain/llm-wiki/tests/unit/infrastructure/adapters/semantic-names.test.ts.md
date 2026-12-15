---
source: tests/unit/infrastructure/adapters/semantic-names.test.ts
source_sha256: a7b083c5bbecaac4db73aa6621258ea01daee35a22dc6925a6b50a794ca6f481
context_sha256: b4285aaf7a3be46eb37922c15ebe63f53da9391c87a1470193b77effcb69bbb2
generated_at: 2026-12-14T16:18:04.300520+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/semantic-names.test.ts

## Purpose
Unit tests for `src/infrastructure/adapters/semantic-names.ts`, which renames the field names application code writes into the OpenTelemetry semantic-convention names that appear on a log line. The file also checks that the rename is wired into the real console/transport format.

## Key elements
- **`describe('toSemanticNames')`**: pure-function tests:
  - Every key in `SEMANTIC_LOG_NAMES` is renamed and its value kept, with no fields added or dropped.
  - Unmapped fields (`level`, `message`, `rung`) pass through unchanged.
  - `actorRole: 'admin'` becomes `'user.roles': ['admin']`, a one-entry list.
  - A serialised `error` object is spread over `exception.type`, `exception.message`, `exception.stacktrace` and `exception.cause`. Any leftover fields (e.g. `code`) go under `exception.details`.
  - A bare error string becomes `exception.message` only.
  - Nested objects are not opened: `metadata` is returned by reference, so `actorUserId` inside it is not renamed.
- **`describe('the transport format applies the rename')`**: an end-to-end test.
  - It sets the environment to `NODE_ENV: 'production'` with `NODE_LOG_PERSONAL_FIELDS: 'redact'`.
  - It runs an audit-shaped record through `resolveConsoleFormat().transform(...)`.
  - It parses the JSON line that Winston stores under `Symbol.for('message')`.
  - It asserts the semantic names: `service.name`, `user.id`, `client.address`, `user_agent.original`, `trace_id`, `http.response.status_code`, `exception.type` and `exception.message`.
  - It asserts that `actorUserId` and `ip` are absent from the output.

## Relationships
- `src/infrastructure/adapters/semantic-names.ts`: the code under test. It provides `SEMANTIC_LOG_NAMES` (used to generate the first test's input) and `toSemanticNames`.
- `src/infrastructure/adapters/logger.ts`: provides `resolveConsoleFormat`, whose real format is exercised in the integration-style test.
- `tests/support/environment.ts`: provides `setEnvironment`, which sets the env vars before the format is resolved. The test imports it as `@tests/environment`.

## Notes
- Ordering matters. Redaction runs before the rename, keyed on the code names. The test expects `ip` to come out as `client.address: '[REDACTED]'`, and the comment notes that a field renamed to `client.address` first would have been missed.
- The Winston `level` and `message` fields keep their names in the output.
- The `error` field is passed as a real `Error` in the transport test and as a plain object or string in the unit tests.
