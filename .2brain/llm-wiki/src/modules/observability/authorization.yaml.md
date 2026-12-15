---
source: src/modules/observability/authorization.yaml
source_sha256: aac0c2e62a346ba660e6b81ff71f69ea48a1583f539e5ba82cda5114d46c305f
context_sha256: 274f4db0641efdc43b3a8733f498e82061b13e824ec243e4e4e49c6adbb6e422
generated_at: 2026-12-14T13:12:55.895099+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/authorization.yaml

## Purpose
Declares the authorization rules and rule sets for the `observability` module. It defines a single permission, reading an `ObservabilitySnapshot`, at platform scope. Health, metrics and the operational audit concern the whole installation rather than one tenant's content.

## Key elements
- **Rule** `read` on `ObservabilitySnapshot`:
  - `module: observability`
  - `scope: platform`
  - Described as "Read health, metrics overview and the operational audit."
- **Set** `ObservabilityDisplay`:
  - `module: observability`
  - Contains one rule, `read:ObservabilitySnapshot`.
  - Described as "Read health, metrics and the operational audit."

## Relationships
- `authorization-roles.yaml` is the sibling file in the same module. This file doesn't reference it by name. Roles there would plausibly use the `ObservabilityDisplay` set or the `read:ObservabilitySnapshot` rule, but that is not visible here.

## Notes
- A comment in the file says this is the only platform-scope module in the boilerplate. That makes the platform-scope invariant testable in the boilerplate itself, rather than only in a downstream project.
- Rules use `action`, `subject`, `module`, `scope` and `description` fields. Sets refer to rules with an `action:Subject` string.
