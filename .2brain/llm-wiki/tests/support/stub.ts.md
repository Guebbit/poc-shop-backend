---
source: tests/support/stub.ts
source_sha256: b1ce61d368e410e5b9925e56a92bc7b098fa7901dedd5dac874872a790080ea2
context_sha256: 1837102931725e6299b37f357b0699d2995d4c86c9f0746668c3f503adb85334
generated_at: 2026-12-14T16:07:24.735939+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/stub.ts

## Purpose
Provides a single, sanctioned type-cast helper for hand-built test stubs. Stubs of framework types (`Request`, `Response`, Mongoose's `CastError`) can't structurally satisfy those types, so some cast is unavoidable. Centralizing it here replaces scattered inline `as unknown as T` casts with one searchable, named function.

## Key elements
- `asStub<T extends object>(value: unknown): T` — casts `value` to `T`. The caller supplies the type explicitly, e.g. `asStub<Request>(stub)`.

## Relationships
The listed neighbors are the account module's test files: factories, strategy doubles, and the unit and integration suites. They sit alongside this file in the dependency graph. The file's own content shows no imports or specific call sites, so the exact usage in each neighbor isn't visible here.

## Notes
- A `no-restricted-syntax` lint rule bans the inline double cast everywhere. This file is the only place the conversion is allowed.
- The file disables `@typescript-eslint/no-unnecessary-type-parameters` on the declaration. The type parameter is deliberately chosen at the call site and doesn't appear in the parameters.
- The cast is unchecked. A stub that doesn't match `T` will not be caught by the compiler.
