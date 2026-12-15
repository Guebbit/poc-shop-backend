---
source: tests/unit/infrastructure/surfaces/create-item-controller.test.ts
generated_at: 2026-12-14T16:31:23.970743+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/surfaces/create-item-controller.test.ts

## Purpose
Unit tests for `createItemController`, the read-one handler factory shared by `products` and `users`. They pin the generated operation name (`get<Entity>Item`), the found/not-found response behaviour, and the ETag header, so that changes to the factory don't silently alter what callers rely on.

## Key elements
- `OBJECT_ID`: a well-formed 24-character hex id. The controller rejects malformed ids before querying the database.
- `makeRequest(id)`: builds a stub Express `Request` with `params.id`, empty `query`, undefined `body`, and `is: () => null`.
- `makeResponse()`: builds a stub `Response` with chainable `status` and `json` mocks, plus `setHeader`, `getHeader` and `removeHeader` mocks.
- **Operation naming** test: makes `fetch` reject and asserts `logger.error` was called with a message containing `getWidgetItem` for entity `widget`. The name is observed through the log line `rejectDatabaseError` writes.
- **Found/not-found round trip** tests:
  - A hit returns status 200 with the fetched row as JSON.
  - `fetch` resolving to `undefined` returns 404 with a body matching `{ type: 'about:blank', status: <number> }`.
  - A malformed id (`'not-an-id'`) also returns 404, and `fetch` is never called.
- **ETag** test: for a row with `editRevision: 12`, asserts `setHeader` is called with `'ETag'` and a value matching `/^"12\.[\w-]+"$/`. That is the edit counter followed by a digest of the body, so an edit form can send it back as `If-Match`.

## Relationships
- `src/infrastructure/surfaces/create-item-controller.ts`: the unit under test. Each test builds a handler with `{ entity, fetch, notFoundKey }`.
- `src/infrastructure/adapters/logger.ts`: replaced in this test with a mock exposing only `logger.error`. That `error` call is how the naming test observes the operation name.
- `tests/support/stub.ts`: supplies `asStub`, which casts the partial request and response objects to `Request` and `Response`.

## Notes
- All tests use a fictional `widget` entity with `notFoundKey: 'widgets.not-found'`, not the real `products` or `users` entities.
- The ETag test builds its own response stub, with `req: { headers: {} }` and no `getHeader` or `removeHeader`, instead of using `makeResponse()`.
