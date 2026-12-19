---
source: tests/support/cases.ts
<<<<<<< HEAD
source_sha256: 09829bf1cac67de398040bd8ecc0b58d7c50d03bf6b248613eae2528b6169790
context_sha256: b84e19b0bc6dd14651c9a8e191e8af717fd2a2c69b8a580304693e187a0e4a56
generated_at: 2026-12-14T15:58:17.129040+00:00
=======
generated_at: 2026-12-19T06:31:55.002697+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/support/cases.ts

## Purpose
<<<<<<< HEAD
Test harness that runs YAML "cases" files (input -> expected output) against this backend. The cases cover logic that must stay code but give identical answers in both backends. The PHP twin runs the same files against its own implementation. Conformance tests use this file to avoid each re-implementing YAML loading and validation.

## Key elements
- `caseBase`: a strict Zod object, `{ name: string (min 1) }`. Every case schema should be built on it. Because it is strict, an unknown or misspelled key in a cases file is rejected. Otherwise it would be dropped and the check would silently stop running in both backends.
- `describeCases(file, caseSchema, run)`: reads and parses a cases YAML file and validates it as `{ cases: T[] }` with the strict schema. It then registers a `describe("shared cases: <file>")` block with one `it` per case, titled by the case's `name`. Each case runs `run(one)`, which may be async and should throw or fail an `expect` when this backend disagrees.
  - `file` is `<topic>`, which resolves to `shared/cases/<topic>.cases.yaml`.
  - `file` can also be `<module>/<topic>`, which resolves to `src/modules/<module>/cases/<topic>.cases.yaml`. The split happens at the first `/`.

## Relationships
All the neighbors are test files that import this harness and call `describeCases` with their own case schema and assertion:
- Cross-cutting conformance tests under `tests/cross-cutting/`: crypto, env-booleans, log-redaction, money, normalize-email, outbox-backoff, permission-model-version, rate-limit-keys, request-headers, security-headers, ssrf.
- Module-level conformance tests: `src/modules/account/tests/unit/code-normalization-conformance.test.ts`, `src/modules/products/tests/unit/availability-conformance.test.ts`, `src/modules/users/tests/unit/password-hash-conformance.test.ts`.
- `tests/contract/ownership-shop.contract.test.ts`.

The file itself reads from the repo's `shared/cases/` and `src/modules/*/cases/` directories, located relative to `__dirname`.

## Notes
- The YAML is read and parsed when `describeCases` is called, which is at test-file collection time. A missing file or a schema violation therefore fails at load rather than as an individual test.
- A file with zero cases fails loudly. `it.each` throws on an empty table.
- `describe` and `it` are used as Jest/Vitest-style globals and are not imported.
- Adding a case is documented in `docs/understand/shared-rules.md#_6-·-adding-a-case`.
=======
Test harness that runs a shared "cases" YAML file (input -> expected output) against this backend. The cases cover logic that must stay as code but must give the same answers in both backends. The PHP twin runs the same YAML files against its own implementation. A case file lives either in the repo-root `shared/cases/<name>.cases.yaml` or in a module's `src/modules/<module>/cases/<topic>.cases.yaml`.

## Key elements
- `caseBase` is a strict Zod object, `{ name: string (min 1) }`. Each case schema is built on it. Being strict, it rejects unknown or misspelled keys. Otherwise a typo would silently turn off a check in both backends.
- `describeCases(file, caseSchema, run)` is the main export.
  - `file` is `<topic>` for a shared file, or `<module>/<topic>` for a module's file. It is given without the cases-file suffix (`.cases.yaml`, appended by the harness).
  - It reads and parses the YAML, then validates it with `z.strictObject({ cases: z.array(caseSchema) })`.
  - It registers `describe("shared cases: <file>")` with one `it.each` test per case, titled by the case's `name`.
  - `run(one)` asserts a single case. It may be async, and it throws or fails an `expect` when this backend disagrees.

## Relationships
- It is used by the conformance tests in `tests/cross-cutting/` for crypto, env-booleans, log-redaction, money, normalize-email, outbox-backoff, permission-model-version, rate-limit-keys, request-headers, security-headers and ssrf.
- It is also used by two module-level tests: `src/modules/account/tests/unit/code-normalization-conformance.test.ts` and `src/modules/users/tests/unit/password-hash-conformance.test.ts`.
- `tests/unit/support/cases.test.ts` tests the harness itself.
- It reads YAML from `shared/cases/` and `src/modules/*/cases/`, resolved relative to `__dirname`.

## Notes
- The path split is on the first `/` in `file`. No slash means `shared/cases/`. With a slash, the part before it is the module name and the rest is the topic.
- An empty cases file fails loudly. `it.each` throws on an empty table.
- The harness relies on the test runner's global `describe` and `it`. It does not import them.
- The file is read synchronously with `readFileSync` when `describeCases` is called, so a missing or malformed YAML file fails at collection time.
- See `docs/understand/shared-rules.md#_6-·-adding-a-case` for how to add a case.
>>>>>>> core
