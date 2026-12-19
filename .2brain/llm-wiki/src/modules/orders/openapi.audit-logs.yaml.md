---
source: src/modules/orders/openapi.audit-logs.yaml
source_sha256: 53f0657b95f56abf3f2b526d24396c84d07a89d3ba8c4f699562735934133af3
context_sha256: b9253308da18853988e422c7b73b3eb83112dd43279fe989d7649afcbde58ba2
generated_at: 2026-12-19T11:43:06.202291+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/openapi.audit-logs.yaml

## Purpose
An OpenAPI 3.1.0 fragment where the orders module adds its own value to the audit-log contract. It adds one `metadata` flag that callers can filter audit logs by. The value lives here rather than in the audit-logs module, so `audit-logs` never names an orders concept. A project without orders therefore has no `flag` parameter.

## Key elements
- `info`: title "orders — audit-logs extension", version `0.1.0`.
- `x-extends.AuditFlag`: the extension point. It appends values to the `AuditFlag` enum, which the file's comments say is declared in the audit-logs module's contract with `x-enum-from` and no values.
  - `ownOrder`: the only value added. It is written on a money step the caller took on their own order (`ownOrderFlag`, as named in the file's comment).

## Relationships
- **`src/modules/orders/openapi.yaml`**: the orders module's main contract and a sibling of this fragment in the same module directory. The file content shows no direct reference between the two.

## Notes
- The `x-extends` and `x-enum-from` keys are vendor extensions, not standard OpenAPI. They are presumably resolved by the project's contract-fragmentation build, which this file doesn't show.
- This file defines no paths or schemas. It contributes only the enum value.
