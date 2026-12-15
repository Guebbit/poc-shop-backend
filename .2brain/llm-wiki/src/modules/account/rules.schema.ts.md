---
source: src/modules/account/rules.schema.ts
source_sha256: 0e93c39eeb2c948efb4233d9f454398343d30f1212710665b6b5cc94d7cdffe1
context_sha256: 6277b53e7bc3f1afb11644d8caa61e5b9910f601b0be8f9824a0038ad1c62f4c
generated_at: 2026-12-14T11:35:01.988929+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/rules.schema.ts

## Purpose
Defines the Zod schema for the account module's section of `rules.yaml`, which holds the two-factor lockout and delivered-code limits as data. It also declares what `npm run regenerate` writes from that YAML, via a `GenerateSpec`. The module header says these are numbers and lists that the PHP twin copies.

## Key elements
- `count` (internal): `z.int().positive()`, a positive whole number used for every field.
- `rulesSchema`: a `z.strictObject` (unknown keys are rejected) with a single top-level key, `twoFactor`, which has two groups:
  - `lockout`:
    - `maxFailures`: wrong codes before the account locks.
    - `lockMs`: length of the first lock in a run, in milliseconds. Each further lock doubles it.
    - `lockMaxMs`: the longest a lock may last, in milliseconds.
    - `maxTotalFailures`: wrong codes in a row after which only a backup code works.
  - `deliveredCodes`:
    - `digits`: digits in a delivered code.
    - `ttlMs`: how long a delivered code is accepted, in milliseconds.
    - `resendSeconds`: seconds between two deliveries of the same method.
    - `maxAttempts`: wrong guesses one code tolerates before it is burned.
- `rulesGenerate`: a `GenerateSpec` with one export, `twoFactorRules`. That export uses the `verbatim` shape on the `twoFactor` field, with the description "The two-factor lockout and delivered-code limits." Its `out` path names the generated output file in the account module directory.

## Relationships
- Imports the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts`, which types `rulesGenerate`. It is a type-only import.

## Notes
- Time units are mixed: `lockMs`, `lockMaxMs` and `ttlMs` are in milliseconds, while `resendSeconds` is in seconds.
- Because every object is strict, a new key in `rules.yaml` must be added here first.
- The header points to `docs/understand/shared-rules.md#_3-·-layout` for the layout of the shared-rules system.
