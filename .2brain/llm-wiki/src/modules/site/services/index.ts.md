---
source: src/modules/site/services/index.ts
source_sha256: 5d8777735f39737fbf0697486cdc5b13d464d92124071744bcbfca247ff349d7
context_sha256: 025a1567e74a1a86e1a89585fbed540d2328bdf01c1d84c1c6383f8c9685689d
generated_at: 2026-12-14T14:15:43.296652+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/site/services/index.ts

## Purpose
Barrel file for the `site` module's services. It re-exports the operations other modules use to read the operator's identity and to require that one is set. Its doc comment points to `docs/modules/site.md#operator-identity` for details.

## Key elements
- `operatorIdentity`: re-exported from `./operator-identity`. It is one of the reads of the operator's identity.
- `operatorIdentityIfSet`: re-exported from `./operator-identity`. It is also an identity read. The name suggests a variant for when the identity may not be set, but the file doesn't show its behavior.
- `requireOperator`: re-exported from `./operator-identity`. It is the check that requires the operator identity.

The file contains no logic of its own.

## Relationships
- `src/modules/site/services/operator-identity.ts`: defines the three exports. This file only re-exports them.
- `src/modules/site/index.ts`: the module's top-level entry point. It is a neighbor in the graph, and the file content doesn't show how the two connect.
- `src/modules/site/tests/unit/operator-identity.test.ts`: the unit test for the operator-identity implementation.

## Notes
- To add or rename a service export, change `operator-identity.ts` and update the export list here.
