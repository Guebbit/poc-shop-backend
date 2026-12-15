---
source: tests/unit/infrastructure/http/router-internals.test.ts
source_sha256: af0fb281542bd259b18005cd53f7494f59e00f432b880db61c7fc453216263be
context_sha256: 159984057f9844fca37dbd6aaf7afaabc64d951a6c022b5635045f60decf94c8
generated_at: 2026-12-14T16:25:10.903735+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/router-internals.test.ts

## Purpose
Pins the undocumented Express internals that a shared routes test helper depends on (`Router.stack`, `layer.route.methods`, `route.stack[].handle`). These are not part of Express's public API, so this test fails loudly in one place if an Express upgrade changes their shape. Without it, such a change would surface as many route suites failing with an obscure `cannot read properties of undefined (reading 'methods')`. A failure means the helper needs updating, not that the application is broken.

## Key elements
- `RouteLayer` (interface): the slice of a route layer the tests read: `route.path`, `route.methods` (a map of method name to boolean) and `route.stack[].handle`.
- `UseLayer` (interface): the slice of a middleware layer the tests read: `route` (always undefined), optional `name`, and `handle`.
- `describe('Router.stack shape')`: builds a probe `Router()` with one `use` middleware and one `get('/:id')` route whose handler is named `isAuth`. It reads the router's `stack` and destructures it into `[useLayer, routeLayer]`.
  - Test 1: `stack` is an array of length 2.
  - Test 2: the route layer has a `route` with an object `methods` map where `get` is `true`, and `route.stack[0].handle` is a function.
  - Test 3: the use-layer's `route` is `undefined`, so middleware layers can be told apart from route layers.

## Relationships
- Imports `asStub` from `tests/support/stub.ts` (via the `@tests/stub` alias). It casts the router to `{ stack: unknown }` and then casts the stack to the layer types, which reaches the non-public properties without typing errors.

## Notes
- Failure means the helper needs updating for a new Express shape, not that the app is broken.
- The doc comment notes that Express has already split its router into a separate `router` package once, which is the kind of change this test is meant to catch.
- The probe router is built inside `describe` (at collection time), not in a `beforeAll`, so any breakage in how `Router()` builds its stack happens at collection time rather than inside an individual `it`.
