---
source: shared/cases/permission-model-version.cases.yaml
source_sha256: cf3a911e437ae52203c5770a6760d93fcf6aed9d612bfa1c7524b2dde25273f2
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T10:36:04.621354+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/permission-model-version.cases.yaml

## Purpose
A shared YAML test-case fixture for the "permission-model version" a client uses to cache its rules. The version is the first 4 bytes of `sha256(sorted rule ids joined by "\n")`, read as a big-endian unsigned integer. Implementations in different languages can run the same cases to check that they produce identical versions.

## Key elements
- `cases` — a list of entries, each with:
  - `name` — a description of the scenario.
  - `ids` — the input list of rule ids.
  - `version` — the expected unsigned 32-bit integer.
- Covered scenarios:
  - Three ids (`read:Product`, `update:Product`, `read:User`) → `4161510200`.
  - The same set in a different order gives the same version, so the input is sorted before hashing.
  - An empty set hashes the empty string → `3820012610`.
  - A single id (`a`) has no separator added → `3398926610`.
  - A non-ASCII id (`['ä', 'z', 'a']`) sorts after the ASCII ids and is hashed as UTF-8 → `4167311475`.

## Relationships
No graph neighbors. The file is standalone data, and no consumers are listed in the dependency graph.

## Notes
- Sorting is by UTF-16 code unit, which is JavaScript's default. Every id in the file is BMP text, where this order equals byte order. An implementation may therefore sort by either, but the cases cannot tell the two apart for ids outside the BMP.
- The header comment refers to "a twin", which suggests the algorithm is implemented in more than one place and checked against this file.
- The ids are joined with `"\n"`, so a single id has no separator and an empty set hashes the empty string.
