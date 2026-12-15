---
source: shared/rules/schemas/frontend-links.generated.schema.json
source_sha256: a4f49328be0998e539882605e7e0a618838fe5d6b53678e4d6683347caf986d2
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T10:40:40.513570+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/schemas/frontend-links.generated.schema.json

## Purpose
A JSON Schema (draft 2020-12) describing the shape of a generated frontend-links data file. The file name suggests it is itself generated, though the content doesn't say what produces it or what consumes it. It constrains a document that maps link names to URLs or paths, maps staff page names to values, and lists static pages.

## Key elements
- `links`: required object. Keys are any string. Values are non-empty strings (`minLength: 1`).
- `staffPages`: required object. Keys are any string. Values are non-empty strings.
- `staticPages`: required array of strings. There is no minimum length or uniqueness constraint on the items.
- Root `additionalProperties: false`: no top-level keys other than the three above are allowed.

## Relationships
No graph neighbors are listed. The schema's contents don't reference any other file.

## Notes
- Only the values of `links` and `staffPages` must be non-empty. The keys have no length or pattern restriction.
- The schema does not say what the strings represent (URLs, routes or something else).
- Because the file is marked generated, edits are probably overwritten on regeneration. This is inferred from the name only, so change the generator rather than this file, if one exists.
