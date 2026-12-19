---
source: tests/support/cases.ts
generated_at: 2026-12-19T12:39:27.191922+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/cases.ts

## Purpose
Test harness that runs a YAML "cases" file (input -> expected output) against this backend. The cases cover logic that must stay in code but give the same answers in both backends. The PHP twin runs the same YAML files against its own implementation. Each conformance test supplies a case schema and an assertion, and this file does the file loading, validation and test registration.

## Key elements
- **`caseBase`**: a strict Zod object, `{ name: string (min 1) }`. Case schemas are built on it. Because it is strict, a typo'd or unknown key in a cases file is rejected. Otherwise it would be silently dropped and the check switched off in both backends.
- **`describeCases(file, caseSchema, run)`**: the only entry point.
  - `file` is `<topic>` for `shared/cases/<topic>.cases.yaml`. It is `<module>/<topic>` for `src/modules/<module>/cases/<topic>.cases.yaml`. Omit the `.cases.yaml` suffix when passing it.
  - It reads and parses the YAML, then validates the document as a strict `{ cases: [...] }` using `caseSchema`.
  - It registers a `describe("shared cases: <file>")` block with one `it` per case, titled by the case's `name`. `run(case)` may be sync or async and should throw or fail an `expect` when this backend disagrees.

## Relationships
All the listed neighbors are consumers. Each is a conformance or contract test that calls `describeCases` with its own case schema and `run` function:
- Cross-cutting conformance tests in `tests/cross-cutting/`:
  - `crypto-conformance.test.ts`
  - `env-booleans-conformance.test.ts`
  - `log-redaction-conformance.test.ts`
  - `money-conformance.test.ts`
  - `normalize-email-conformance.test.ts`
  - `outbox-backoff-conformance.test.ts`
  - `permission-model-version-conformance.test.ts`
  - `rate-limit-keys-conformance.test.ts`
  - `request-headers-conformance.test.ts`
  - `security-headers-conformance.test.ts`
  - `ssrf-conformance.test.ts`
- Module-scoped tests, which use the `<module>/<topic>` form:
  - `src/modules/account/tests/unit/code-normalization-conformance.test.ts`
  - `src/modules/products/tests/unit/availability-conformance.test.ts`
  - `src/modules/users/tests/unit/password-hash-conformance.test.ts`
- `tests/contract/ownership-shop.contract.test.ts`

## Notes
- `describe`, `it` and `it.each` are used as globals (test-runner globals), not imported.
- The directories are resolved from `__dirname`, relative to the repo root, as `shared/cases` and `src/modules`.
- A file with no cases fails loudly. Zod parses each case strictly, and `it.each` throws on an empty table.
- The file is read and parsed synchronously when `describeCases` is called, so a missing or malformed YAML file fails at collection time.
- See `docs/understand/shared-rules.md#_6-·-adding-a-case` for how to add a case.
