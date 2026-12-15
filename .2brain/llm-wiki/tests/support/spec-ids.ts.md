---
source: tests/support/spec-ids.ts
source_sha256: 9ce927acf0dd63d95d016aba62a79d16523221ce1be42901992fa40834799503
context_sha256: 429b64f309f078fe70700c358cdbe5b9fa82f51427c37e7ba30c33868497c202
generated_at: 2026-12-14T16:06:53.227319+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/spec-ids.ts

## Purpose
Finds every place `openapi.yaml` lets a request carry an id (path params, query params, JSON body fields) by matching the shared `Id` schema's pattern, rather than from a hand-maintained list. `malformed-ids.test.ts` uses it to check the one-answer-per-position rule on every declared route, including routes added later.

## Key elements
- `Segment` — one step down a body: an object key (`string`) or `0` (`number`) for the first array element.
- `isContractId(node)` — true when a resolved schema node's `pattern` equals `CONTRACT_ID_PATTERN`.
- `idFieldsOf(node, prefix?)` — recursively collects the key paths to all id-typed fields in a resolved schema. It descends into `properties`, `items` (as segment `0`), and `oneOf`/`anyOf` variants (without extending the prefix).
- `idPathParameters(operation)` — names of path parameters whose schema is the contract id.
- `idQueryFields(operation)` — id key paths across query parameters, each starting with the parameter name.
- `idBodyFields(operation)` — id key paths in the operation's `bodySchema`.
- `fieldName(segments)` — joins segments with `.` into the dotted name a 422 reports, e.g. `items.0.productId`.
- `setPath(target, segments, value)` — writes `value` at a path in `target`, creating intermediate objects, or arrays when the next segment is a number. It mutates in place.

## Relationships
- Imports `CONTRACT_ID_PATTERN` from `src/infrastructure/http/ids.ts`, so the runtime id definition and the spec walk share one source of truth.
- Imports the `Operation` and `SchemaNode` types from `tests/support/spec-walk.ts`, which supplies the resolved operations and schemas these helpers inspect.
- Consumed by `tests/integration/malformed-ids.test.ts`, as the file header states. The other neighbors (`tests/fuzz/negative.fuzz.test.ts`, `tests/support/spec-arbitraries.ts`) are related through the dependency graph. The code here doesn't show how they use it.

## Notes
- Only the first array element (index `0`) is represented, so array-item ids are addressed by a single representative path.
- `setPath` overwrites an existing non-object value on the way down, and an existing object or array is kept as is.
- `isContractId` matches by pattern string equality, so an id-like schema with a different pattern is not detected.
