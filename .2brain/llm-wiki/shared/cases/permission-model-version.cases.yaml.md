---
source: shared/cases/permission-model-version.cases.yaml
source_sha256: cf3a911e437ae52203c5770a6760d93fcf6aed9d612bfa1c7524b2dde25273f2
context_sha256: ef1bf1698bf4a1ea79816a060f34fead9b1e78ea57bd5c822f7c218473544425
generated_at: 2026-12-19T10:48:07.296408+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/permission-model-version.cases.yaml

## Purpose
Shared test cases that pin down how a "permission-model version" is computed. A client caches its permission rules under this version. It is the first 4 bytes of `sha256(sorted rule ids joined by "\n")`, read as a big-endian unsigned integer. The file is language-neutral, so multiple implementations (the header calls them "twins") can check they produce identical versions.

## Key elements
- `cases`: a list of entries. Each has `name`, `ids` (a list of rule id strings) and `version` (the expected unsigned 32-bit integer).
- Covered scenarios:
  - Three ids (`read:Product`, `update:Product`, `read:User`) give `4161510200`.
  - The same set in a different order gives the same `4161510200`, so order is irrelevant.
  - An empty set hashes the empty string and gives `3820012610`.
  - A single id (`a`) has no separator to add and gives `3398926610`.
  - A non-ASCII id (`ä`, with `z` and `a`) sorts after the ASCII ids and is hashed as UTF-8, giving `4167311475`.

## Relationships
- Neighbor: `shared/authorization-keys.generated.yaml`. The ids in these cases (for example `read:Product`) follow the same `action:Subject` form as authorization rule keys. The content shown does not say how the two files are linked, such as whether the generated file is the source of those ids.

## Notes
- Sorting is by UTF-16 code unit, which is JavaScript's default. Every id in the file is BMP text, where that order equals byte order. An implementation may therefore sort either way and still match.
- The `ä` case is the only one that exercises non-ASCII handling. Implementations must hash UTF-8 bytes.
- The empty-set case means an empty rule set still gets a defined version, not an error or zero.
