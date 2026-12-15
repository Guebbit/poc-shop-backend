---
source: src/modules/audit-logs/module.yaml
source_sha256: bf46d517dd1afb51c3d198a2063f6cba3a3d25e3c49efff4b082afcff69841f4
context_sha256: 4a177da1d9d4ab507aa312043eb34c31b2a7545f91368472a8b5588d84d7984b
generated_at: 2026-12-14T12:13:38.004794+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/module.yaml

## Purpose
Module manifest for the `audit-logs` module. It declares the module's summary, domain classification, tags, and its dependency on another module. The summary says the module owns the audit trail and its own read endpoint, while the platform operator's view lives in observability.

## Key elements
- `summary`: Says the module owns the audit trail. The read endpoint belongs to this module. The platform operator's view is in observability, not here.
- `subdomain: generic`: Classifies the module as a generic subdomain.
- `tags: [tier:core]`: Tags the module as `tier:core`.
- `dependsOn`: Lists one dependency, `access`. The inline comment gives the reason: the module writes reasons on a refusal row, and the operator's incident view leaves those reasons out.

## Relationships
- `src/modules/audit-logs/module.ts` and `src/modules/audit-logs/openapi.yaml` sit next to this manifest in the same module directory. The manifest doesn't reference either file, so any link between them is by convention only.
- The summary's mention of a "read endpoint" is the only hint of an API surface. The manifest does not say that `openapi.yaml` defines it.

## Notes
- The only declared dependency is `access`. The manifest does not show whether it is a code or a data dependency.
- The `dependsOn` comment says refusal rows carry reasons that the observability incident view omits. This is why the module has its own read endpoint rather than relying on observability.
