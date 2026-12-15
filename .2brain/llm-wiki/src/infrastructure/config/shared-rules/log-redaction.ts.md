---
source: src/infrastructure/config/shared-rules/log-redaction.ts
source_sha256: 7b61b6bae6e4a135ad38497a36919f8fc94b6eaae0055c77897719b95a24f470
context_sha256: 078b05b95c36781a52cd41dc5215f6041bb588859fd33a65b66ac69502179e47
generated_at: 2026-12-14T10:55:13.143867+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/log-redaction.ts

## Purpose
Defines the Zod schema for `shared/rules/log-redaction.yaml`. That YAML file declares which log keys are credentials, which are personal data, and which URL query parameters a trace span may not carry. This file holds only the shape of the data, not the rules themselves.

## Key elements
- `logRedactionSchema`: an exported `z.strictObject` with four required fields. Unknown keys are rejected.
  - `sensitiveFields`: exact key names (after normalisation) whose values are replaced and never logged.
  - `sensitiveKeyFragments`: fragments that make a key sensitive wherever they appear in it.
  - `personalFields`: personal-data keys, hashed by default rather than dropped.
  - `traceUrlSecrets`: query parameters a span's URL attributes may not carry in clear.
- `names` (module-private): a non-empty array of non-empty strings, used for every field.

## Relationships
- `src/infrastructure/config/shared-rules/registry.ts` is a neighbor in the same `shared-rules` directory. It is presumably where this schema is registered or consumed.
- `src/infrastructure/adapters/log-scrub.ts` is the likely consumer of the validated rule lists when scrubbing logs.
- Neither relationship is visible in this file. It only exports the schema.

## Notes
- Imports must be relative only, per the module comment, which points to `src/infrastructure/config/shared-rules/load.ts` for the reason.
- Every list must have at least one entry, and every entry must be a non-empty string. An empty list or empty string fails validation.
- `strictObject` means a new key in the YAML must be added here first.
