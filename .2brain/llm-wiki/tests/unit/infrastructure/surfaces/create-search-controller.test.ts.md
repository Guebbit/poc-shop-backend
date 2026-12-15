---
source: tests/unit/infrastructure/surfaces/create-search-controller.test.ts
source_sha256: 5ad5c16708821babbaa3ec939912bcfb5e7103f7c518a0f5614e26785f3ef5f7
context_sha256: 19a44af505a6fb980325e08b5d8ce30261bed65f334104bfea1ab57542eecd37
generated_at: 2026-12-14T16:31:30.771660+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/surfaces/create-search-controller.test.ts

## Purpose
Unit tests for `createSearchController`, the factory that builds the search-controller handler shared by list-and-search modules. They pin the behaviors the factory owns: `id` treated as a batch filter, the sort grammar, the module overlay (`extendInput`), and the refusal (422) and failure (500) responses.

## Key elements
- `schema` — a zod query schema with an optional `id: string[]`.
- `sortSchema` — a zod schema mirroring the contract's sort grammar: 1–3 tokens from `price`, `-price` and `title`, plus an optional `userId`.
- `makeRequest(query)` — builds a stubbed Express `Request` (empty `params`, `body: undefined`, `is: () => false`) via `asStub`.
- `makeResponse()` — builds a stubbed `Response` with jest mocks for `setHeader`, `getHeader`, `removeHeader`, `status` and `json`. The last two are chainable.
- Test groups:
  - **id is a batch filter** — a repeated `id` key yields every value, and a single value becomes a one-element array.
  - **module overlay** — the `extendInput` value overrides a caller-supplied `userId`. The overlay receives split sort tokens (`['price', '-price']`), not the raw CSV.
  - **the answer** — a successful search responds with `status(200)` and the result as the JSON body.
  - **refusals and failures**:
    - A body `sort` of `[]` gets 422 and no search.
    - Body sorts that are a CSV inside an item, a padded token, a bare string, or an empty string get 422 and no search (`it.each`).
    - Query sorts given as a CSV or a repeated key are split into the expected arrays.
    - A token outside the enum gets 422.
    - A rejected search gets exactly one `status(500)` call, never a 200. The JSON body is an object with `type: 'about:blank'` and a numeric `status`.
    - A blank query sort (`,` or a space) reaches `runSearch` with no `sort` property at all.

## Relationships
- Imports `createSearchController` from `src/infrastructure/surfaces/create-search-controller.ts` and calls it with `{ entity, schema, runSearch, extendInput? }`.
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to create typed `Request` and `Response` stubs.

## Notes
- Only the query string is split on commas. Body `sort` values must already be well-formed arrays, otherwise they get 422.
- Cases that never expect a search use a bare `jest.fn()` for `runSearch` and assert it was not called.
