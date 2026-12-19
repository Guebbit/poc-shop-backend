---
source: tests/unit/infrastructure/surfaces/create-item-controller.test.ts
generated_at: 2026-12-19T12:46:22.251287+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/surfaces/create-item-controller.test.ts

## Purpose
Unit tests for `createItemController`, the read-one controller factory shared by `products` and `users`. They pin the generated operation name (`get<Entity>Item`), which callers rely on and which is observed through the log line written on a database error. They also pin the found/not-found response behaviour, so a naming change is safe only while that behaviour stays untouched.

## Key elements
- `jest.mock` of `@infrastructure/adapters/logger`: replaces `logger` with `{ error: jest.fn() }` so log calls can be asserted.
- `OBJECT_ID`: a well-formed id (`65dc8a99604c307b702b5ccc`). The controller rejects any other id before it queries the database.
- `makeRequest(id)`: builds a stub `Request` with `params.id`, empty `query`, undefined `body`, and `is: () => null`.
- `makeResponse()`: builds a stub `Response` with chainable `status` and `json` mocks, plus `setHeader`, `getHeader` and `removeHeader` mocks.
- Test groups:
  - **Operation naming**: when `fetch` rejects, the mocked logger's `error` is called with a message containing `getWidgetItem` for entity `widget`.
  - **Found/not-found round trip**:
    - A hit returns status 200 and `json` with the fetched row.
    - `fetch` resolving to `undefined` returns 404 with a body that matches `{ type: 'about:blank', status: <number> }`.
    - A malformed id (`'not-an-id'`) returns 404 and never calls `fetch`.
  - **ETag**: for a row with `editRevision: 12`, `setHeader('ETag', …)` is called with a value matching `/^"12\.[\w-]+"$/`. That value is the edit counter followed by a digest of the body. The test comment says an edit form can send it back as `If-Match`.

## Relationships
- `src/infrastructure/surfaces/create-item-controller.ts`: the unit under test. It is called with `{ entity, fetch, notFoundKey }`, and the returned handler is invoked with `(request, response)`.
- `src/infrastructure/adapters/logger.ts`: the module replaced by the `jest.mock`. The test imports the mocked `logger` and asserts on its `error` calls to check the operation name.
- `tests/support/stub.ts`: supplies `asStub` (imported as `@tests/stub`), which casts partial objects to `Request` and `Response`.

## Notes
- The tests use a fake entity (`widget`) with the `notFoundKey` `widgets.not-found`. The expected operation name is `getWidgetItem`, which capitalizes the entity.
- The ETag test builds its own response stub. It adds `req: { headers: {} }` and omits `getHeader` and `removeHeader`.
