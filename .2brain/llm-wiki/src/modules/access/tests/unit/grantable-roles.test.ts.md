---
source: src/modules/access/tests/unit/grantable-roles.test.ts
source_sha256: 16e651683d78b79c36f36cb67867dd3fe23e537a843540889d22e0d584df7d47
context_sha256: e8f27f85b1751606b0b719293e7cba27fbb295136c4517b80f489468d525df1c
generated_at: 2026-12-14T11:25:07.909953+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/tests/unit/grantable-roles.test.ts

## Purpose
Unit tests for `grantableRoles` in isolation. They check which tenant roles each preset caller may hand out, using the same rule `validateGrant` applies on the write path. The expected values are laid out as tables. If a role is added to `shared/rules/authorization-roles.generated.yaml` and changes who may grant what, a row here shows up for review.

## Key elements
- `everyTenantRole`: the names of all `PRESET_ROLES` whose scope is `tenant`, in declaration order.
- `assignableTenantRoles`: the tenant roles where `assignable !== false`. This excludes `system`, the actor background work runs as.
- `refuses(call)`: runs a synchronous call and returns `true` if it throws. This lets one `expect` cover both outcomes of a table row.
- `describe('grantableRoles')` cases:
  - **Per-role table:** `admin` gets all assignable tenant roles. `moderator` and `support` get `[]`.
  - **No keys:** a caller holding no permission keys gets `[]`.
  - **System actor:** `system` is never offered, even to `admin`. `assertCanGrant('tenant', 'system', …)` throws `/never assigned/`.
  - **Platform roles:** no platform role (e.g. `operator`) is offered in tenant scope.
  - **Write-path agreement:** for `admin` and `moderator` against every tenant role, `refuses(assertCanGrant)` must equal `!grantableRoles(...).includes(role)`.

## Relationships
- `src/kernel/permissions.ts` provides `PRESET_ROLES` (the role definitions, filtered by `scope` and `assignable`) and `permissionsOfRole` (turns a role name into the caller's permission keys).
- `src/modules/access/services/index.ts` is where `grantableRoles` and `assertCanGrant` are imported from, via `../../services`. `src/modules/access/services/grants.ts` is the neighbor that sits behind that barrel. The test file does not import it directly.
- `../../repository` is mocked with empty `membershipRepository` and `tenantRepository` objects, so no data access is involved.

## Notes
- The tests rely on the rule "hold `assign:Role`". Only a role manager (`admin`) can grant, and it can grant any assignable role.
- `customer` and `unverified` are not grantable roles, because an audience is computed rather than assigned.
- The agreement test keeps the list function and the enforcement function consistent with each other. A change to one that isn't made to the other fails it.
