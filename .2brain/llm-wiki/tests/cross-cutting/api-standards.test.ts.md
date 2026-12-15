---
source: tests/cross-cutting/api-standards.test.ts
source_sha256: c77576cc3e23e8c3d45384ccec4b24d76d35d543665c4f836275b0f38320f6fd
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-14T15:22:20.761315+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/api-standards.test.ts

## Purpose
Turns two REST standards, stated in prose in the contract and module-layout docs, into automated checks so a new module cannot satisfy them only partway. Both rules are read from source (module `openapi.yaml` fragments and `src/**/*.ts`), never from the generated bundle, so a failure points at a file a person edits.

## Key elements
- **`contracts`**: every module under `MODULES_ROOT` that has an `openapi.yaml`, parsed with `yaml` into `{ module, fragment }`.
- **`SchemaNode` / `OperationNode` / `Fragment`**: minimal typings for the slice of OpenAPI the checks read (`x-error-codes`, `paths`, `components.schemas`).
- **`enumValues(fragment, node)`**: resolves a schema's enum, following local `#/components/schemas/` `$ref`s and `allOf` branches.
- **`sourceFiles(dir)`**: recursively lists `.ts` files, skipping any directory named `tests`.
- **`callText(source, start)`**: extracts a call's text up to its matching closing parenthesis by counting parentheses.
- **Rule 1 – "a resource with a lifecycle status publishes required actions"**:
  - `NOT_A_RECORD`: a name-prefix regex (`Search|Export|Update|Create|Observability`) that excludes request bodies, exports and health reads.
  - `EXEMPT`: a map of `module.Schema` to the reason a status-bearing record has no `actions`.
  - `lifecycleRecords`: schemas whose `status` enum has more than one value.
  - Tests:
    - a canary that at least 3 records are found;
    - every non-exempt record has `actions` in both `properties` and `required`;
    - no exempt record has since published required `actions`.
- **Rule 2 – "a 409 refusal carries an error code"**:
  - `CALL`: a regex matching `generateReject(409`, `refuse(409` and `rejectResponse(x, 409`.
  - `refusals`: every such call in `src`, with its `path:line` and call text.
  - Tests:
    - a canary that at least 20 refusals are found;
    - each call names a `code` or an `ERROR_CODES` reference;
    - every code referenced through `ERROR_CODES` in those calls appears in some fragment's `x-error-codes` or in the shared root contract.

## Relationships
- Imports `MODULES_ROOT` and `REPO_ROOT` from `tests/support/paths.ts` (aliased `@tests/paths`) to locate the module fragments, `src`, and the shared root contract.

## Notes
- The canary tests (minimum counts of 3 records and 20 refusals) guard against a layout change that would leave a sweep empty and passing. The record floor is set to what the core modules alone clear.
- Detection of 409 calls is regex-based: only the three call forms above are seen, and a code is recognised only as `code,`, `code:`, `code}` or an `ERROR_CODES` reference.
- The codes the root contract lists cover those no module owns, such as idempotency and rate limits.
- To exempt a record, add it to `EXEMPT` with a reason. The staleness test fails once the exemption is no longer needed.
