---
source: tests/unit/infrastructure/surfaces/create-item-controller.test.ts
generated_at: 2026-12-15T06:44:17.678924+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/surfaces/create-item-controller.test.ts

## Purpose
Unit tests for `createItemController`, the read-one controller factory shared by `products` and `users`. They pin the generated operation name (`get<Entity>Item`), the found/not-found response behaviour, and the ETag header. The operation name is observed indirectly, through the log line written on a database error. The not-found tests exist so a naming change can be shown not to alter the response behaviour.

## Key elements
- `OBJECT_ID`: a well-formed id (`65dc8a99604c307b702b5ccc`). The controller rejects any other id before it queries the database.
- `makeRequest(id)`: builds a stub Express `Request` with `params.id`, an empty `query`, no `body`, and `is: () => null`.
- `makeResponse()`: builds a stub `Response` with chainable `status` and `json` mocks and mock `setHeader`, `getHeader` and `removeHeader`.
- `jest.mock` of the logger module: replaces its `logger` export with `{ error: jest.fn() }`.
- Test groups:
  - **Operation naming:** when `fetch` rejects, the mocked logger's `error` is called with a message containing `getWidgetItem` for entity `widget`.
  - **Found/not-found round trip:**
    - A hit returns status 200 with the fetched row as the JSON body.
    - A `fetch` that resolves to `undefined` returns 404 with a body matching `{ type: 'about:blank', status: <number> }`.
    - A malformed id (`'not-an-id'`) returns 404 and `fetch` is never called.
  - **ETag:** for a row with `editRevision: 12`, `setHeader` is called with `'ETag'` and a value matching `/^"12\.[\w-]+"$/`. The two parts are the edit counter and a digest of the body.

## Relationships
- `src/infrastructure/surfaces/create-item-controller.ts`: the unit under test. Each test passes it `entity`, `fetch` and `notFoundKey` options and calls the returned handler with `(request, response)`.
- `src/infrastructure/adapters/logger.ts`: mocked in this file via `jest.mock`. The naming test asserts on the mocked logger's `error`, which the controller reaches via `rejectDatabaseError`.
- `tests/support/stub.ts`: supplies `asStub` (imported as `@tests/stub`), which casts the partial request and response objects to `Request` and `Response`.

## Notes
- The tests use a fictional `widget` entity and the key `widgets.not-found`, so they don't depend on the real `products` or `users` modules.
- The ETag test builds its own response stub, with `req: { headers: {} }` and no `getHeader` or `removeHeader`, instead of using `makeResponse()`.
