---
source: shared/rules/schemas/rate-limits.generated.schema.json
source_sha256: 8b3c5da87fe4e54c2d54eade6e32bbfb609ccd58bebadca6841ab52fbb1aba1f
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T10:41:05.600766+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/schemas/rate-limits.generated.schema.json

## Purpose
A generated JSON Schema (draft 2020-12) that describes the shape of a rate-limit registry. It validates a single top-level `rateLimits` map whose entries define each named rate limit: its display name, namespace, environment variable override, default maximum, window, bounds description, and audit setting. The `.generated` name indicates it is produced by tooling rather than edited by hand.

## Key elements
- **`rateLimits`** (required, only allowed top-level property): an object with arbitrary string keys. Each value must match the entry schema below.
- **Entry fields** (all required, no extra properties allowed):
  - `name`: non-empty string.
  - `namespace`: kebab-case string, matching `^[a-z][a-z0-9]*(-[a-z0-9]+)*$`.
  - `environmentVariable`: must match `^NODE_[A-Z0-9_]+$`, so it must start with `NODE_`.
  - `defaultMax`: positive integer, at most 9007199254740991.
  - `windowMs`: either the literal string `"shared"` or a positive integer (at most 9007199254740991).
  - `bounds`: non-empty string.
  - `audited`: either a boolean or the literal string `"first"`.

## Relationships
No graph neighbors. Nothing in the dependency graph is shown importing or referencing this file. The file does not declare any `$ref` or `$id`.

## Notes
- `additionalProperties: false` applies at both the root and entry level, so unknown fields are rejected.
- `bounds` is only constrained to be a non-empty string. The schema does not say what format it uses.
- The meaning of `"shared"` for `windowMs` and `"first"` for `audited` is not defined in the schema.
- The schema does not check that namespaces or environment variable names are unique across entries.
- Because the file is generated, change the generator rather than this file. The generator is not identified here.
