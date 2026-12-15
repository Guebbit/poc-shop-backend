---
source: tests/cross-cutting/log-redaction-conformance.test.ts
source_sha256: dc2057b98fea42765ff6d3935ddb805f533dd25e5ce4ab3e2b2e73ceca94e1e4
context_sha256: 286f569648dc142fa391f07507fdae0245563b699ae819894f28c75f0d3ab647
generated_at: 2026-12-14T15:26:04.483889+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/log-redaction-conformance.test.ts

## Purpose
Conformance test that runs the shared cases of `log-redaction` against this repository's own log-redaction code. The PHP twin's logger must answer the same cases identically, so the file keeps the two implementations in agreement. The key lists come from `shared/rules/log-redaction.yaml`, which the redaction code reads. The message mask is code, and this test pins its behaviour.

## Key elements
- `redactionCase`: a zod discriminated union on `kind`, with three variants, each extending `caseBase`:
  - `key`: a `key` string and `expect` of `'redact'` or `'keep'`.
  - `traceUrl`: an `input` span request target and the `expect` string it should be masked to.
  - `message`: an `input` message and the `expect` string it should be masked to.
- `HASH_SPAN`: regex matching `{hash:X}` in an expected string, which stands for the digest of X.
- `describeCases('log-redaction', redactionCase, ...)`: the test body, run once per case:
  - `key`: calls `redactSensitiveFields({ [key]: 'value' })`. If the value is unchanged the result is `keep`, otherwise `redact`.
  - `traceUrl`: checks that `redactUrlSecrets(input)` equals `expect`, with each `{hash:X}` replaced by `correlationDigest(X)`.
  - `message`: checks that `serializeError(new Error(input)).message` equals `expect`, with the same `{hash:X}` substitution.

## Relationships
- `src/infrastructure/adapters/logger.ts`: provides `redactSensitiveFields` (the key redaction walk) and `serializeError` (the path every logged error takes, so the message case also tests the wiring).
- `src/infrastructure/runtime/otel-sdk.ts`: provides `redactUrlSecrets`, used for span request targets (`traceUrl` cases).
- `src/infrastructure/security/pseudonymise.ts`: provides `correlationDigest`, used to expand `{hash:X}` spans in expected values.
- `tests/support/cases.ts`: provides `caseBase` and `describeCases`, the harness that loads the cases and registers one test per case.

## Notes
- Expected values never hold literal digests. They use `{hash:X}` placeholders, which are resolved at test time with `correlationDigest`.
- The `message` cases go through `serializeError`, not a bare mask function.
