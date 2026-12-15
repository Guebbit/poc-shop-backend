---
source: src/modules/stats/authorization-roles.yaml
source_sha256: 080b6777def1780bea0dd621445a28c4fd74728746f43a625f429ba015f3fb5e
context_sha256: 7f3aba86ac2efd0d4afe36d962f2b90d926a48df14042f45873919e465614311
generated_at: 2026-12-14T14:18:14.363297+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stats/authorization-roles.yaml

## Purpose
Declares which roles hold which permissions from the `stats` module. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. The authorization model is described in `docs/understand/authorization-model.md`.

## Key elements
- `grants`: top-level map from role name to the list of permissions that role holds from this module.
- `grants.manager`: grants `StatsDisplay`. A comment in the file says the sales numbers are the manager's job and that managers can already see every payment.
- `grants.admin`: grants `StatsDisplay`.

## Relationships
- `src/modules/stats/authorization.yaml` is the sibling file in the same module. This file assigns `StatsDisplay` to roles, so `StatsDisplay` is presumably defined there. The file content does not show that definition.

## Notes
- The header says the merged output is generated, so edit this source file rather than `shared/rules/authorization-roles.generated.yaml`, then rerun `npm run regenerate`.
- The header comment mentions audiences as well as roles, but only `manager` and `admin` appear here.
