---
source: src/modules/observability/authorization.yaml
source_sha256: aac0c2e62a346ba660e6b81ff71f69ea48a1583f539e5ba82cda5114d46c305f
context_sha256: a53ae0d1921fc741d2e2cad6ca2ce01016ab4d05081182d8ee8b3f12793f5a96
generated_at: 2026-12-19T11:38:20.700410+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/authorization.yaml

## Purpose
Declares the authorization rules and rule sets for the `observability` module. It defines a single platform-scope permission covering health, metrics and the operational audit. Those concern the whole installation, not one tenant's content.

## Key elements
- **Rule `read:ObservabilitySnapshot`**: action `read` on subject `ObservabilitySnapshot`, module `observability`, scope `platform`. Described as "Read health, metrics overview and the operational audit."
- **Set `ObservabilityDisplay`**: module `observability`. It bundles the single rule `read:ObservabilitySnapshot` and is described as "Read health, metrics and the operational audit."

## Relationships
- `authorization-roles.yaml` and `openapi.yaml` sit alongside this file in the module. Neither is referenced from this file's contents. The set name `ObservabilityDisplay` and the `read:ObservabilitySnapshot` rule are the identifiers that sibling files would use to refer to these permissions.

## Notes
- A header comment says this is the only platform-scope module in the boilerplate. That makes the platform-scope (not tenant-scoped) invariant testable in the boilerplate itself rather than only in a downstream project.
- Rules are referenced inside sets with the `action:subject` format (for example `read:ObservabilitySnapshot`).
