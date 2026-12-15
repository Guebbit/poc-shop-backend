---
source: src/modules/api-keys/authorization.yaml
source_sha256: 018ea5191b35064344e35ad51f5bbe58ff1762cf38158fcdf6a0c0933fc49c0e
context_sha256: 3816efcded7e2741d217f368d60e2641e4c9fc2558e29d6094197eb0190a4612
generated_at: 2026-12-14T12:07:32.295791+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/authorization.yaml

## Purpose
Declares the authorization rules and rule sets for the `api-keys` module. It defines which actions can be performed on the `ApiKey` subject (the tenant's machine-to-machine credentials) and groups those actions into named sets for display and management.

## Key elements
- **`rules`** – three tenant-scoped permissions on `ApiKey`:
  - `read:ApiKey` – list the tenant's credentials. It never returns a key's secret. It sets `credential: false`.
  - `create:ApiKey` – mint a credential. Its description says it carries its own floor: a credential can never hold a permission the minter lacks. It requires `stepUp: critical`. A comment explains why: a minted credential outlives the session that made it, so a stolen access token could otherwise turn short-lived access into a long-lived key.
  - `delete:ApiKey` – revoke a credential. The description calls this soft and immediate, and the row stays readable. It sets `credential: false`.
- **`sets`** – named bundles of rules, each tagged `module: api-keys`:
  - `ApiKeyDisplay` – `read:ApiKey`.
  - `ApiKeyManagement` – `create:ApiKey` and `delete:ApiKey`.

## Relationships
- `authorization-roles.yaml` is a neighbor in the same module. The set names defined here (`ApiKeyDisplay`, `ApiKeyManagement`) are the natural units for roles to reference. The content here doesn't show how roles consume them.
- `openapi.yaml` is a neighbor in the same module and describes the API surface. The content here doesn't show how the two files link.

## Notes
- `credential: false` appears on `read` and `delete` but not on `create`. The file doesn't say what the flag controls. It may mean these actions can't be held by a credential, but this is not stated here.
- `create` is the only rule with a `stepUp` requirement.
- Rules are referenced inside sets as `action:Subject` strings (e.g. `create:ApiKey`).
