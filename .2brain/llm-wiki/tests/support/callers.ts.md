---
source: tests/support/callers.ts
source_sha256: 963552387599fb43b8eb5f7783d9a2829c8904536d2ec18a2caf3a5c0b355c05
context_sha256: aba4fa1d8bb6732095b3f7addb2ad589f79dc22e23252c1a845196b04e07c4cf
generated_at: 2026-12-14T15:58:05.585003+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/callers.ts

## Purpose
Test fixtures that build the actors a test acts as, by role rather than by flag. A manager and a support agent differ in every authorization rule but in no flag, so naming the role is what proves anything about the rule. Roles come from `shared/rules/authorization-roles.generated.yaml`, so a preset renamed there fails here rather than in a route's integration test.

## Key elements
- `TEST_TENANT_ID` (`'default'`): the single site every fixture belongs to. Multi-tenant behaviour is left to the conformance suite.
- `identity(id)` (private): filler identity fields (email, username, `authTime`, `amr: ['pwd']`, 2FA and consent off). Per the file, only `roles` and `tenantId` are read by authorization decisions.
- `asRole(role, id?)`: builds a full `AuthContext`.
  - A staff role goes in `roles.tenant`. An audience name (`customer`, `unverified`) gets `tenant: null`, with `platform` always `null`.
  - Staff get `authenticatorArmed: true`, because without an authenticator app their role grants nothing.
  - `verified` is true for every persona except `unverified`.
- Role shortcuts: `asCustomer`, `asAdmin`, `asManager`, `asSupport`, `asModerator`. Each wraps `asRole` with a default id such as `test-manager`.
- `asOperator(id?)`: platform-scope operator (`roles.platform: 'operator'`, no tenant role). It is not a super-admin and holds no bare key, so it cannot read one tenant's data. It is the pair to `asAdmin` in scope tests.
- `testCallerContext`: a constant `CallerContext` with an anonymous caller and `analyticsConsent: false`, for unit tests that call a service directly.
- `callerAs(role, id?)`: a tenant-scope `TenantCaller`, built with `callerInScope(asRole(...), 'tenant')`. This is what authorization, audit rows and analytics see.
- `callerContextAs(role, id?)`: a `TenantCallerContext` for a specific role, with consent off. Its stated example is the granter behind an `assignRole` call.
- `strangerCaller()`: an anonymous caller, the `guest` role as the evaluator sees it.

## Relationships
- Imports `anonymousCaller`, `callerInScope` and `isAudienceName` from `src/kernel/permissions.ts`. Audience detection and caller construction are delegated there.
- Imports the types `AuthContext`, `Caller`, `CallerContext`, `TenantCaller` and `TenantCallerContext` from `@types`.
- Used by the listed access and account tests (unit, integration and contract) to act as a given role.

## Notes
- The `callerInScope` import comment says staff whose role lacks an armed authenticator get no grants. `asRole` therefore sets `authenticatorArmed` for staff automatically.
- A platform-scope `Caller` is not provided. Build one with `callerInScope(asOperator(), 'platform')`.
- `asRole` accepts any string, including roles a module declares. Nothing in this file validates the name.
