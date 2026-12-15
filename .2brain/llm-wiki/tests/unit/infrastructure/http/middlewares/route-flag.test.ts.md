---
source: tests/unit/infrastructure/http/middlewares/route-flag.test.ts
source_sha256: 22932067feff8a0902b553b7b906e57eaf7586fd6419da93e53a0329cc827499
context_sha256: c66c2545d09002f3c0fa3fb648aef87c96305839a80d6725bfb005941a9a7616
generated_at: 2026-12-14T16:23:47.947043+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/route-flag.test.ts

## Purpose
Unit tests for the `routeFlag` middleware, which lets two routes (`DELETE /products/:id/hard` and `DELETE /products/:id?hardDelete=true`) reach the same controller with a single input declaration. These cases pin the middleware's own behaviour. The mechanism it relies on, express keeping a mutated `request.params` for the rest of the handler chain, is covered by the products/users integration suites.

## Key elements
- `makeRequest(params)`: builds a stubbed express `Request` with only `params` set, via `asStub`.
- `response`: a shared empty `Response` stub. The middleware never touches it on the pass path.
- `describe('routeFlag')` cases:
  - Writes the flag onto `request.params` (`{ id: 'abc', hardDelete: 'true' }`) and calls `next` exactly once.
  - Writes the string `'true'`, not a boolean. Route params are always strings, and `readInput` decodes declared booleans from string transports, so the controller still sees a real `true`.
  - Accepts an explicit value: `routeFlag('hardDelete', 'false')` writes `'false'`.
  - Leaves already-matched params (`id`, `productId`) untouched.

## Relationships
- `src/infrastructure/http/middlewares/route-flag.ts`: the unit under test. `routeFlag(name, value?)` returns an express middleware `(request, response, next)`.
- `tests/support/stub.ts`: supplies `asStub`, imported as `@tests/stub`, which casts partial objects to `Request`/`Response` types.

## Notes
- The default value is the string `'true'`, as shown by the first two cases.
- Only the pass path is tested. There are no cases for error handling or for a response being used.
