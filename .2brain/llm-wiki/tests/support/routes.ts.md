---
source: tests/support/routes.ts
source_sha256: ab86bc9cc20080ce8a994dedbbaef50a1679e8795008bd3c1c32cf62203cb947
context_sha256: 21147f810a45bf5734e3e23a38b16178a53c5b826fccd04ee5ad88de2ae1976c
generated_at: 2026-12-14T16:05:00.141986+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/routes.ts

## Purpose
Test support for reading a module's mounted Express route table back out of its router, and for mocking middleware factories so their arguments stay visible. A `routes.ts` is configuration written as code and fails silently toward more access (a dropped `requirePermission`, a wrong cache tag). Module route tests use this helper to assert the whole table (every method, path, and middleware chain), so any edit to a route table changes a test in the same commit.

## Key elements
- `PermissionAsk` (exported interface): `{ action, subject }` that a `requirePermission` guard checks, typed from `@kernel/permissions`.
- `routeTable` (referenced in the header and in `optionsOf`'s docs; its definition is past the visible portion of the file): returns rows of method, path, `chain`, and `permissions`. `permissions` lists every `requirePermission` guard on the route, from its own stack and from router-level `use`.
- `optionsOf(chain, factory)`: finds the chain entry starting with `factory(`, parses its `key=value` pairs back into an object, and throws if no such entry exists. Positional arguments such as `setCache`'s `ttl` are skipped.
- `cacheMock()`: factory for `jest.mock` of the cache middleware. It spreads the real module, so `noStore` keeps working, and replaces `setCache` and `invalidateCache` with labelled pass-throughs. `setCache` records the ttl, tags, key parameters, `keyAs`, `browserRevalidate` and `languageNeutral`.
- `securityMock()`: replaces `buildRateLimiter` so each budget is labelled by its `namespace`. It also labels `rateLimiter` as `global`, `apiKeyLimiter` as `api-key` and `uploadLimiter` as `uploads`.
- `routeFlagMock()`: replaces `routeFlag(flag)` with a labelled pass-through.
- `authGuardsMock()`: spreads the real authorizations module. It relabels only `requireFreshAuth(tier)` and `requireFreshAuthWhen(tier)`, so assertions can check the step-up tier.
- A further mock for `upload` follows in the file. The visible text says it calls through to the real `upload.image()`, but the rest is not shown (`storageMock` is named in the header).
- Internal helpers (not exported):
  - `ROUTE_LABEL`, a `Symbol.for('tests.routeLabel')` key that labels are stored under.
  - `labelled`, `passThrough`, `text`, `list`, `tagsLabel` and `parseValue`, which build and parse the labels.

## Relationships
- Mocks and wraps `src/infrastructure/http/middlewares/cache.ts`, `rate-limit.ts` and `upload.ts`. For cache and rate-limit it keeps the real exports by spreading the actual modules.
- Wraps `src/kernel/middlewares/authorizations.ts` in `authGuardsMock`. `isAuth`, `requirePermission` and `getAuth` pass through unchanged because they are named functions.
- Imports the `PermissionAction`, `PermissionSubject` and `StepUpTier` types from `src/kernel/permissions.ts`.
- Imports `asStub` from `@tests/stub` to build a sample request for tag functions.
- Consumed through the `@tests/routes` alias by the module route tests: `src/modules/account/tests/unit/routes.test.ts`, `src/modules/addresses/tests/unit/routes.test.ts`, `src/modules/cart/tests/unit/routes.test.ts`, `src/modules/delivery/tests/unit/routes.test.ts`, `src/modules/inventory/tests/unit/routes.test.ts`, `src/modules/invoicing/tests/unit/routes.test.ts`, `src/modules/locales/tests/unit/routes.test.ts`, `src/modules/notes/tests/unit/routes.test.ts` and `src/modules/notifications/tests/unit/routes.test.ts`. The locales contract test, `src/modules/locales/tests/contract/api.contract.test.ts`, is also a neighbor.

## Notes
- Each test file must declare its own `jest.mock(...)` because mocks are hoisted per registry. The factory must use `require('@tests/routes')`, since `jest.mock` factories cannot close over scope. Example: `jest.mock('@infrastructure/http/middlewares/cache', () => require('@tests/routes').cacheMock());`
- Express keeps only the mounted function. Declared functions like `isAuth` and `requirePermission` keep their names, but factory-built middleware is an anonymous closure, hence the labels.
- `requirePermission` guards expose `permission` directly. This is real code, not a test label.
- Tag functions are evaluated with a sample request (`locale: 'pt-br'`, body tag `sv-se`), so labels show the canonical tag, such as `locale:pt-BR`.
- `optionsOf` parses the rendered label strings, as a stopgap over structured labels. Changing the label format therefore means changing the parser.
- Rate-limit relabelling applies to modules' own `rate-limits.ts` only if they import `buildRateLimiter` after the mock is installed. The three budgets built inside the real rate-limit module need their own entries, because they are constructed before the override applies.
