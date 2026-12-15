---
source: shared/rules/schemas/jobs.generated.schema.json
source_sha256: 9057e74778da5a6e6e853641c7ba2c489887cda1c53fca3da21eb4da68afdfe2
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T10:40:50.915484+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/schemas/jobs.generated.schema.json

## Purpose
A generated JSON Schema (draft 2020-12) describing a configuration object that declares scheduled jobs. It validates a top-level `jobs` map, where each entry defines a job's name, cron-style schedule, summary, and optional staleness threshold. The `.generated` name suggests it is produced by tooling rather than edited by hand.

## Key elements
- **Root object**: requires a `jobs` property; no other top-level keys allowed (`additionalProperties: false`).
- **`jobs`**: an object keyed by arbitrary strings. Each value is a job definition object.
- **Job definition** (no extra properties allowed):
  - `name` (required): string matching `^(reap|sweep):[a-z0-9]+(-[a-z0-9]+)*$`. It must start with `reap:` or `sweep:` followed by a lowercase kebab-case slug.
  - `schedule` (required): string of exactly five whitespace-separated fields, each made only of digits and `*`, `/`, `,`, `-` (a cron-like expression). The pattern checks characters only, not value ranges.
  - `summary` (required): non-empty string.
  - `staleAfter` (optional): either a positive integer (maximum 9007199254740991) or the literal string `"none"`.

## Relationships
No graph neighbors. Nothing in the dependency graph is linked to this file.

## Notes
- Because the file is generated, change the source it is generated from and regenerate, rather than hand-editing it. The generator is not visible here.
- The maximum of `9007199254740991` on `staleAfter` is typical of schemas derived from a JavaScript/TypeScript (e.g. Zod) integer type.
- The `staleAfter` unit is not stated in the schema.
- The map key and the `name` field are validated independently, so the schema does not require them to match.
- The schedule pattern does not accept names such as `@daily` or `MON`, because only digits and `*/,-` are allowed.
