---
source: src/modules/orders/openapi.audit-logs.yaml
source_sha256: 53f0657b95f56abf3f2b526d24396c84d07a89d3ba8c4f699562735934133af3
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-15T06:20:34.391142+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/openapi.audit-logs.yaml

## Purpose
An OpenAPI 3.1.0 contract fragment where the orders module adds its own value to the audit-logs contract. It declares the one `metadata` flag a caller can filter audit logs by. Because the value lives here, the `audit-logs` module never names it, and a project without orders has no `flag` parameter.

## Key elements
- `openapi: 3.1.0` and `info`: the fragment is titled "orders — audit-logs extension", version `0.1.0`.
- `x-extends.AuditFlag`: a vendor extension that appends values to the `AuditFlag` enum declared in the audit-logs module's `openapi.yaml`.
  - `ownOrder`: the only value added. It is written on a money step the caller took on their own order (`ownOrderFlag`, as named in the file's comment).

## Relationships
- The dependency graph lists no neighbors.
- Per the file's header comment, it extends `AuditFlag` in the audit-logs module's contract, which declares `x-enum-from` and no values of its own. This is a comment-level reference, not a graph edge.

## Notes
- This fragment has no `paths` or `components`. It only contributes enum values through `x-extends`.
- Adding more orders-specific flags means appending entries under `AuditFlag` here, not editing the audit-logs contract.
- The header comment points to a build doc on contract fragmentation for the convention.
