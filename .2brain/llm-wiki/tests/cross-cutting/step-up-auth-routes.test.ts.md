---
source: tests/cross-cutting/step-up-auth-routes.test.ts
source_sha256: 43ec283f5499673f64d29178f7f130100f5d19a0e313cd2b718595570610c046
context_sha256: f537a7192561795f29093b072c8fdab513ff21e3f53d1f68fd1d24ee553386e9
generated_at: 2026-12-14T15:30:41.147933+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/step-up-auth-routes.test.ts

## Purpose
An app-wide guard test for step-up (fresh-auth) protection on identity routes in the `account` and `users` routers. A single table, `STEP_UP_ROUTES`, declares which routes carry `requireFreshAuth` or `requireFreshAuthWhen` and at which tier (critical or sensitive). This way a new route inherits the check instead of relying on someone remembering it. The shop's money routes are covered in a sibling file, `step-up-auth-routes-shop.test.ts`.

## Key elements
- `ROUTERS`: maps module name (`account`, `users`) to its Express router. The names are the key prefix used in `STEP_UP_ROUTES`.
- `STEP_UP_ROUTES`: maps `${module} ${METHOD} ${path}` to the exact guard labels expected, such as `requireFreshAuth(critical)` or `requireFreshAuthWhen(sensitive)`. Examples:
  - `account DELETE /` carries both a conditional and an unconditional critical guard.
  - The `account` 2FA routes are critical.
  - Session, email-change, OAuth-link and export routes are sensitive.
  - `users POST /`, `/:id/activate` and `/:id/deactivate` use the conditional critical guard.
- `mountedStepUps()`: walks every router with `routeSignatures` and `guardsOn`. It keeps all labels starting with `requireFreshAuth(` or `requireFreshAuthWhen(`, and returns them keyed like the table.
- Three tests:
  - No stale entry: every table key is still a mounted route.
  - Each entry (`it.each`): the route's guards contain the expected labels (`arrayContaining`).
  - Exactness: `mountedStepUps()` must equal `STEP_UP_ROUTES`. A route gaining or losing the guard, or changing tier, fails the test.

## Relationships
- Imports `router` from `src/modules/account/routes.ts` and `src/modules/users/routes.ts`, the routers under test.
- Uses `guardsOn`, `routeSignatures` and the mock factories `cacheMock`, `securityMock`, `storageMock` and `authGuardsMock` from `tests/support/routes.ts` (aliased `@tests/routes`). The file mocks the cache, rate-limit, upload and `@kernel/middlewares/authorizations` modules with these factories. `authGuardsMock` is what records the guard labels the table compares against.
- `tests/contract/authorization-contract.test.ts` is a graph neighbor, but this file does not import it.

## Notes
- This guard covers only routes where freshness belongs to the route, meaning the caller's own record, which no permission key names. Where freshness belongs to the action, `shared/authorization-keys.generated.yaml` declares `stepUp:` and `requirePermission` enforces it. Examples are `delete:User`, `create:Refund` and `assign:Role`, and those routes mount no step-up guard. `tests/unit/kernel/step-up.test.ts` covers that path.
- Guard lists compare all step-up labels on a route, not only the first. Some routes carry two, such as `DELETE /account` and `POST /email-change`. For `DELETE /account`, the unconditional guard is the only gate for accounts without a second factor.
- Conditional guards (`requireFreshAuthWhen`) only prompt in certain cases. For example, `POST /password` only asks for an OTP when a second factor is armed, and `users POST /` only prompts when the create names a role.
- Labels are matched exactly as `authGuardsMock` records them, so a change to the label format breaks the table.
