---
source: tests/cross-cutting/authenticated-controllers.test.ts
source_sha256: 2a22b1955194f9b6792ee8ebbcddf9102d5afdd520828edadcd65c77daa470ab
context_sha256: 042b838e2eca335b3357734d215581479ac67910810ad70c81f008ad6cab8ff2
generated_at: 2026-12-14T15:22:40.285672+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/authenticated-controllers.test.ts

## Purpose
A cross-cutting guard test with two halves. First, any controller that asserts `authContext!` must only be mounted on routes carrying `isAuth`, so a public route can't hit `undefined.id` at runtime. Second, every `requirePermission` behind `isAuthOrCredential` must ask for a tenant-scoped rule with no owner condition, so credential (`sk_...`) callers aren't broken by it.

## Key elements
- `moduleNames()`: lists every directory under `MODULES_ROOT`.
- `ASSERTS_AUTH_CONTEXT` (`/\bauthContext!/`): matches only non-null assertions. Optional reads (`authContext?.x`) and helper parameters are deliberately not flagged. It matches `authContext!` rather than `request.authContext!`, so destructuring doesn't hide the assertion.
- `handlersReadingAuthContext(moduleRoot)`: scans `controllers/*.ts` in a module. For each file containing the assertion, it collects the names from `export const <name> = ` declarations. It returns an empty set if there is no `controllers` directory.
- `handlersMountedUnauthenticated(router)`: walks `effectiveRouteTable(router)` and collects every handler in the chain of each row that lacks `isAuth` in `applies` or `chain`.
- `permissionsBehindCredentialGuard(router)`: collects the `permissions` of each row that has `isAuthOrCredential` in `applies` or `chain`.
- Mocks: the `cache`, `route-flag`, `upload` and `rate-limit` middlewares are replaced with `cacheMock`, `routeFlagMock`, `storageMock` and `securityMock` from `@tests/routes`.
- Tests, `describe('every controller reading the caller is mounted behind isAuth')`:
  - No handler that asserts an auth context may be mounted on a route without `isAuth`.
  - A canary requires more than 10 such handlers in total.
- Tests, `describe('every requirePermission behind isAuthOrCredential ...')`:
  - Every rule asked for must be declared with `scope === 'tenant'` and no `conditions`.
  - No asked rule may have `credential === false`.
  - A canary requires more than 10 asks in total.

## Relationships
- `tests/support/routes.ts` provides `effectiveRouteTable`, the `PermissionAsk` type and the four middleware mock factories.
- `tests/support/routed-modules.ts` provides `routersOfModule(name)`, which returns the Express routers of a module.
- `tests/support/paths.ts` provides `MODULES_ROOT`.
- `src/kernel/permissions.ts` provides `findRule` and `ruleId`, used to look up the declared rule (scope, conditions, credential flag) for each permission ask.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is a graph neighbor. This file contains no direct interaction with it.

## Notes
- The first guard filters on `isAuth` and not `isAuthOrCredential`. A credential resolves to `request.caller` with no `authContext`, so widening the filter would remove the only check against a 500 there.
- Route auth status comes from the resolved Express stack (`effectiveRouteTable`), not from regexing `routes.ts` source. Guards written through variables, spreads or multi-line `router.use` are therefore handled.
- Handler identification is by name: the exported handler names found in controller source are matched against the handler names in the route chain.
- The canary tests (more than 10) exist so that an empty result means "all guarded", not "nothing was scanned".
