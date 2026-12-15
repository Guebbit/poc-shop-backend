---
source: tests/unit/infrastructure/http/named-handler.test.ts
source_sha256: 17c0b8c03df588ef07f80506525646c4719606cfea242952de41cb10c3c26460
context_sha256: 245d05dd4c47f9a942a08e95900a5d966371a45333da76a1af93aa7f7ad5c982
generated_at: 2026-12-14T16:24:15.564904+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/named-handler.test.ts

## Purpose
Unit tests for `namedHandler` from the HTTP controller module. They check that the wrapper function carries the operation's name and that it otherwise behaves exactly like the handler it wraps.

## Key elements
- **`names the returned function after the operation`**: calls `namedHandler('getThing', () => undefined)` and asserts `handler.name === 'getThing'`.
- **`forwards the request and response and returns what the handler returns`**: wraps a `jest.fn()` that returns `'answer'`. It then calls the wrapped handler with stub `Request` and `Response` objects. It asserts that the result is `'answer'` and that the inner function was called with exactly those two arguments.

## Relationships
- **`src/infrastructure/http/controller.ts`**: provides `namedHandler`, the unit under test (imported via the `@infrastructure/http/controller` alias).
- **`tests/support/stub.ts`**: provides `asStub`, imported via the `@tests/stub` alias. The tests use it to build empty `Request` and `Response` stubs typed as the Express types.

## Notes
- The `Request` and `Response` stubs are empty objects (`asStub<Request>({})`). The tests only check that the same objects are passed through and never read their contents.
- The file's header comment states the intent: the name is only worth having if the wrapped handler's response is untouched.
