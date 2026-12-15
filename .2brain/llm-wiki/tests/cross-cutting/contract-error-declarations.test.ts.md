---
source: tests/cross-cutting/contract-error-declarations.test.ts
source_sha256: c01d3b72da192125edcd8e6830aa92aac157783ab634358565e7f1ffb9c14fd5
context_sha256: eb3b5260d6230b6415df75a60540faeff0f49c879842aa4b7999793573eccf03
generated_at: 2026-12-14T15:23:49.539458+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/contract-error-declarations.test.ts

## Purpose
A Jest cross-cutting test that checks every error status the id rule and the guards can answer is also declared in the OpenAPI contract. The contract is shared byte for byte with the paired frontend and the PHP twin, so an undeclared status leaves their generated types without a response the API can send. It reads the per-module `openapi.yaml` fragments, not the generated bundle, so a failure points at a file someone edits.

## Key elements
- `operations()` reads every module's `openapi.yaml` under `MODULES_ROOT`. For each route and HTTP method it returns `{ module, route, method, codes }`, where `codes` are the declared response statuses.
- `takingAnId()` keeps operations whose path matches `TAKES_AN_ID` (`/\{[^}]*[Ii]d\}/`). The match is on the parameter name, not a route list.
- `describe('declared error responses')`:
  - A canary test expects more than 40 operations and at least 20 taking an id, so a rename can't leave the sweeps empty.
  - A test requires `404` on every operation that takes an id in its path.
- `sendsEnrollment(action, subject)` decides whether the guard would send `SECOND_FACTOR_ENROLLMENT_REQUIRED`. It tries each preset role with `verified` true and false, builds a stub `AuthContext`, and checks whether the role is withheld unenrolled but would hold the rule once enrolled.
- `obligationsOf(route)` derives the `{ status, code }` pairs a mounted route's guards require:
  - `401 REAUTH_REQUIRED` from a `requireFreshAuth` guard, or from a rule with `stepUp`.
  - `403 <rule.deniedCode>` from a rule that has one.
  - `403 SECOND_FACTOR_ENROLLMENT_REQUIRED` when `sendsEnrollment` is true.
- `specKey(route)` converts a mounted `:param` path to the spec's `{param}` form, e.g. `GET /products/{id}`.
- `describe('declared error codes')` holds three tests:
  - Every catalogue code not `scope: app` is listed on at least one operation. The two idempotency codes are exempt when no operation takes an `Idempotency-Key` header.
  - Every guard-made code is listed on every operation whose route mounts the guard. A mounted route that matches no spec operation is reported as `unmatched`.
  - The permission names in each operation's `bearerAuth` and `apiKeyAuth` security scopes match what its route's guards ask. The test also looks for stale entries in the other direction.

## Relationships
- `tests/support/paths.ts` (`@tests/paths`) supplies `MODULES_ROOT`.
- `tests/support/contract-routes.ts` (`@tests/contract-routes`) supplies `everyMountedRoute()` and `MountedRoute`, which carry the route table's `guards` and `permissions`.
- `tests/support/spec-walk.ts` (`@tests/spec-walk`) supplies `errorCodeIndex()`, `listOperations()` and `readSpec()`, which expose the contract's catalogue, `listed` codes, app-scoped codes and `requiredHeaders`.
- `src/kernel/permissions.ts` supplies `PRESET_ROLES`, `callerForSubject`, `findRule`, `ruleId` and `staffRoleWithheld`. `src/kernel/ability.ts` supplies `holds`. The guard expectations come from these rather than from a second list.
- `tests/support/stub.ts` supplies `asStub`, and `AuthContext` comes from the types module (`src/types/auth-context.ts`, via `src/types/index.ts`).
- It mocks `@kernel/middlewares/authorizations` with `authGuardsMock()` from `@tests/routes`.
- The header names a separate response-contract check as the runtime test for service codes only a test can see. It is not imported here.
- The header names a separate integration test as covering the 422 on a body or query id.

## Notes
- `GET /account`, `GET /observability/events` and `GET /observability/metrics` are deliberately not asserted. Whether each is an omission or a deliberate shape is left to those endpoints, since the contract is shared across three repos.
- Failures are collected into arrays and compared with `toEqual([])`, so the output lists every offender.
- The mount-to-spec match is strict: an unmatched route fails the test so the sweep can't shrink silently.
