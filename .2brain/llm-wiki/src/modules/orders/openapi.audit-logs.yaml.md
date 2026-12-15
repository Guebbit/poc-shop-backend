---
source: src/modules/orders/openapi.audit-logs.yaml
generated_at: 2026-12-14T13:22:27.035594+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/openapi.audit-logs.yaml

## Purpose
An OpenAPI 3.1.0 contract fragment where the orders module extends the audit-logs module's contract. It adds the one `metadata` flag a caller can filter audit entries by. The orders-specific value lives here, so `audit-logs` never names it. A project without orders has no `flag` parameter.

## Key elements
- `openapi: 3.1.0` and `info`: the fragment's metadata. Title is "orders — audit-logs extension", version `0.1.0`.
- `x-extends`: a vendor extension that appends values to an enum declared in another contract.
  - `AuditFlag`: the target enum, declared in the audit-logs module's `openapi.yaml` (referenced as `../audit-logs/openapi.yaml`).
  - `ownOrder`: the value appended. It is written on a money step the caller took on their own order (`ownOrderFlag`).

## Relationships
- No dependency-graph neighbors are listed for this file.
- The header comment says `AuditFlag` is declared with `x-enum-from` and no values in the audit-logs module's contract, and this fragment supplies `ownOrder`.
- The header comment points to a build doc on contract fragmentation (the "extending another module's contract" section) for the approach.

## Notes
- The dependency runs one way. `audit-logs` does not reference orders. Orders attaches itself through `x-extends`.
- To add another orders-specific audit flag, append it to the `AuditFlag` list here. Don't add it to the `audit-logs` contract.
- `x-extends` and `x-enum-from` are custom extensions, so a build step that merges fragments presumably handles them. The file doesn't show how.
