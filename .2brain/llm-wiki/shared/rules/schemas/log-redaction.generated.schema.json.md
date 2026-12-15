---
source: shared/rules/schemas/log-redaction.generated.schema.json
source_sha256: 3f132716ce0d7748f5c0fdf85031a260e6198ec8815c3a18c10c97e0cd5fc388
context_sha256: fa312fa33215790c76bb8a845847562bafd3585ef2badb217ab1a0ba5dc77e63
generated_at: 2026-12-14T10:40:55.404700+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/schemas/log-redaction.generated.schema.json

## Purpose
A generated JSON Schema (draft 2020-12) that defines the shape of the log-redaction rules data. It requires four lists of strings that identify what should be scrubbed from logs. The `.generated` name indicates it is produced by tooling, not written by hand.

## Key elements
All four properties are required. Each is an array with at least one item (`minItems: 1`), and each item is a non-empty string (`minLength: 1`).

- `sensitiveFields`: names of fields treated as sensitive.
- `sensitiveKeyFragments`: key-name fragments that mark a key as sensitive.
- `personalFields`: names of fields holding personal data.
- `traceUrlSecrets`: secrets to be handled in trace URLs.

The top level is `type: object` with `additionalProperties: false`, so unknown keys are rejected.

## Relationships
- `src/infrastructure/adapters/log-scrub.ts` is the related log-scrubbing adapter. The schema describes the rule categories it would work with. This page does not confirm how the adapter loads or validates the rules.

## Notes
- Don't edit this file by hand. Change the source it is generated from and regenerate it.
- Empty lists and empty strings fail validation, so every category must have at least one non-empty entry.
- Adding a new category requires updating both `properties` and `required`, because extra properties are disallowed.
