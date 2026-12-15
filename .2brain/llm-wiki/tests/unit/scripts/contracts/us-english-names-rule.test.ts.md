---
source: tests/unit/scripts/contracts/us-english-names-rule.test.ts
source_sha256: e308393b522e89d935551263b5552a54f44814a6cd68dbfec4f2f58cd42db311
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T16:42:14.715240+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/us-english-names-rule.test.ts

## Purpose
Tests the `names-in-us-english-*` Spectral rules. These rules reject British spellings in machine-read names (operationId, schema, property, enum value, error-code key, channel, message) and leave prose alone. The tests run the real local Spectral CLI against small scratch YAML documents and check which rule codes fire.

## Key elements
- `run`: promisified `execFile`, so the CLI can be spawned without blocking the event loop.
- `scratch` and the `afterEach` hook: track the temp folders created for each case and delete them afterwards.
- `ROOT` / `SPECTRAL`: the repo root and the path to the local Spectral binary, which the `lint:*` scripts also use.
- `spellingFindings(ruleset, document)`: writes the document to a temp dir and runs `spectral lint --format json` with the given ruleset from `shared/contracts`. It returns `"<code> <json.path>"` for each finding whose code starts with `names-in-us-english`.
  - The exit code is ignored. A non-zero exit rejects the promise, and the helper reads `stdout` from the rejection.
  - When the output starts with `[]`, it parses only `[]` and drops the trailing summary line.
- `openapi(names)`: builds an OpenAPI 3.1 fragment from a given operationId, schema name, property name, enum value and `x-error-codes` key. The fragment also contains the prose "The order was cancelled." and "A cancelled thing".
- Test suites:
  - **OpenAPI**, using the `spectral.modules.yaml` ruleset:
    - British names (`getCatalogueFacets`, `CancellableThing`, `cancelledAt`, `cancelled`, `ORDER_NOT_CANCELLED`) produce exactly one finding for each of these rules: `enum-values`, `error-codes`, `operation-ids`, `properties`, `schema-names`. The British prose produces none.
    - US names (`getCatalogFacets`, `CancelableThing`, `promisedAt`, `canceled`, `ORDER_NOT_CANCELED`) produce no findings. `promisedAt` checks that a word merely ending in letters like "-is-" is not flagged.
  - **AsyncAPI**, using the `spectral.asyncapi.names.yaml` ruleset:
    - A document with `order.cancelled` and `OrderCancelledEvent` triggers the `channels`, `messages` and `schemas` rules.
    - The US-spelled channel and schema produce no findings.

## Relationships
No graph neighbors. The test reads its rulesets by path from `shared/contracts` and spawns the Spectral CLI as an external process, so it has no tracked dependency on other files.

## Notes
- The tests spawn the real CLI, which takes about a second to start, so each case is slow compared with a pure unit test.
- The OpenAPI British case asserts the exact sorted set of rule codes. The AsyncAPI case uses `arrayContaining`, so extra findings would not fail it.
- Only findings whose code starts with `names-in-us-english` are considered. Other Spectral findings on the scratch documents are ignored.
