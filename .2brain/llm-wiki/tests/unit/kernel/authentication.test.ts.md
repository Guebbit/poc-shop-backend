---
source: tests/unit/kernel/authentication.test.ts
source_sha256: 1e9d7f7b3cb81bea9ef59793c854a7aac87387bdaf5c77644946c0b4980ba790
context_sha256: 46bc89c983fd07a0c64134a467531fd064cffcf759d7113e19dbeffb1cc3d259
generated_at: 2026-12-14T16:32:23.794259+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/authentication.test.ts

## Purpose
Unit tests for `src/kernel/authentication.ts` covering the branch where no auth resolver is registered (no `account` module in the build). The file exists separately so the module-level `resolver` stays unset, since Jest gives each test file its own module registry. It also tests the rules for registering resolvers.

## Key elements
- **`describe('... with no resolver registered')`**: imports `resolveBearer`, `resolveCookie`, `watchCookie` and `cookieAuthenticatesRequests` directly and never registers a resolver.
  - The three resolvers each resolve to `{ miss: 'malformed' }`, so the caller sees a guest rather than an error or outage.
  - `cookieAuthenticatesRequests()` returns `false` instead of throwing. `getAuth` calls it on every cookie-carrying request.
- **`freshKernel()`**: loads a new copy of `@kernel/authentication` through `jest.isolateModulesAsync`, so each case starts with no resolver installed. It throws if the isolated module fails to load.
- **`makeResolver()`**: builds a stub `AuthResolver` that answers `{ miss: 'malformed' }` for every lookup. `cookieAuthenticates` returns `false` and `clearDeadCookie` does nothing. Only its object identity matters to the tests.
- **`describe('a second sign-in module')`**:
  - A second, different `registerAuthResolver` call throws `'two sign-in modules installed'`.
  - Registering the same resolver instance again does not throw.
  - `registerCredentialResolver` also throws `'two sign-in modules installed'` when a second, different resolver is registered. The stubs implement `fromBearerToken`.

## Relationships
- Tests `src/kernel/authentication.ts` through the `@kernel/authentication` alias. It uses the `AuthResolver` type and the `resolveBearer`, `resolveCookie`, `watchCookie`, `cookieAuthenticatesRequests`, `registerAuthResolver` and `registerCredentialResolver` exports.

## Notes
- The no-resolver tests use the top-level import and rely on its state being untouched. The registration tests use `freshKernel()` so their registrations never leak into other cases.
- Adding a `registerAuthResolver` call to the top-level import would break the no-resolver tests.
- The header comment says a sibling test file, `tests/unit/kernel/authorizations.test.ts`, registers a resolver at module load and covers the registered path.
