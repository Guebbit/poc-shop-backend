---
source: src/modules/addresses/tests/spec-world.ts
source_sha256: 5c2a6dbbf94614a2acde45d2e73f6098f654935d19f870dfb81b948b366ef4cf
context_sha256: 3be7ca70b000291165ac371a30b91984dacada74846c878e080548377f17d9b7
generated_at: 2026-12-14T12:05:08.632210+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/tests/spec-world.ts

## Purpose
Declares what the `addresses` module contributes to the shared "world" used by the sweeps (the cross-module test runs). It supplies one address-book entry for the account the sweep runs as. That entry fills the `{addressId}` parameter and any `/account/addresses` path.

## Key elements
- `specWorld` (exported `SpecWorldContribution`), with these fields:
  - `key: 'addressId'`: the name under which the seeded value is registered.
  - `seed(owner)`: calls `addressService.create` with the owner's `_id` (as a string). It uses a fixed address: label `home`, Ada Lovelace, Via Roma 1, Modena 41121, IT. It returns `created.data.id`. If `created.success` is false, it throws `spec-world: the address was refused`.
  - `parameters: ['addressId']`: the path parameters this value fills.
  - `pathPrefixes: [/^\/account\/addresses\//]`: the paths this contribution applies to.
  - `personalData: 'addresses'`: a personal-data tag for the module. The file doesn't say how it is consumed.

## Relationships
- `src/modules/addresses/service.ts`: provides `addressService`, whose `create` method is called to create the seeded entry.
- `tests/support/spec-world.ts`: the source of the `SpecWorldContribution` type, imported through the `@tests/spec-world` alias. The sweep harness presumably consumes this export, but the file doesn't show how.

## Notes
- The first entry in an account's book is its default, so the seeded address becomes the account's default address.
- The seed assumes a fresh account with an empty book. That is why a refusal is treated as an error and not as a "book full" case.
- The header's `@see` points to a section named "what to clean up by hand" in a module-removal doc, which suggests this file is one of the things to clean up when the module is removed.
