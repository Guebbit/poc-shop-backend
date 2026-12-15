---
source: tests/unit/scripts/contracts/extends-map.test.ts
source_sha256: 01b44af41fc1cfdff1a356833c71447a4183b2e98f56ddf6abf463d2f9315c6e
context_sha256: 40928797b0951ec7c98009be283159ccce623ec967f1a6ed038f5173f5ea723d
generated_at: 2026-12-14T16:39:39.425653+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/extends-map.test.ts

## Purpose
Unit tests for `scripts/contracts/extends-map.ts`, the shared reader of a fragment's `x-extends` declaration used by both the OpenAPI and AsyncAPI bundlers. The tests pass plain values directly and check what is refused and with what error message.

## Key elements
- **`parseExtendsMap` tests**
  - A valid map of non-empty string lists (e.g. `{ Kind: ['a', 'b'], Union: ['C'] }`) is returned unchanged.
  - A table-driven `it.each` checks that invalid input throws, matching these messages:
    - scalar, list, or `null`: `x-extends must be a map`
    - non-list value, or a list of non-strings: `x-extends Kind must be a list of strings`
    - empty list: `x-extends Kind is an empty list`
    - repeated entry: `x-extends Kind names the same entry twice`
- **`requireDeclared` tests**
  - Names that the fragment declares do not throw.
  - With `['A', 'B']` against `{ A: {} }`, it throws `frag: variant B is not declared`. This shows it reports the first undeclared name.

## Relationships
- Imports `parseExtendsMap` and `requireDeclared` from `scripts/contracts/extends-map.ts`, the only module under test.
- The second argument in each call (`'frag'`) is a fragment label. Error messages include it, as in `frag: variant B is not declared`.

## Notes
- The tests assert error messages by regex, so changing the wording in `extends-map.ts` will fail them.
- No bundler is involved. Behavior is checked only on the extracted helpers.
