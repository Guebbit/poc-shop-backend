---
source: src/modules/account/rules.schema.ts
generated_at: 2026-12-19T11:14:54.695712+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/rules.schema.ts

## Purpose
Defines the Zod schema for the account module's section of `rules.yaml`, and the spec that tells the generator what to write from it. The rules are two-factor lockout and delivered-code limits. The module doc says the PHP twin copies these numbers as data. `npm run regenerate` turns the validated YAML into a generated TypeScript file.

## Key elements
- `count` (not exported): a positive integer, `z.int().positive()`. Every numeric field uses it.
- `rulesSchema`: a `z.strictObject` that has a single top-level key, `twoFactor`. Unknown keys are rejected at every level. It has two groups:
  - `lockout`:
    - `maxFailures`: wrong codes before the account locks.
    - `lockMs`: duration of the first lock in a run, in milliseconds. Each further lock doubles it.
    - `lockMaxMs`: the longest a lock may last.
    - `maxTotalFailures`: wrong codes in a row after which only a backup code works.
  - `deliveredCodes`:
    - `digits`: digits in a delivered code.
    - `ttlMs`: how long a delivered code is accepted, in milliseconds.
    - `resendSeconds`: seconds between two deliveries of the same method.
    - `maxAttempts`: wrong guesses one code tolerates before it is burned.
- `rulesGenerate` (a `GenerateSpec`): names the output path as `rules.generated.ts` in the same directory as this file. It has one export, `twoFactorRules`. That export uses the `verbatim` shape and takes the `twoFactor` field.

## Relationships
- Imports the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts` (a type-only import). `rulesGenerate` is typed against it.

## Notes
- Units differ by field: most durations are in milliseconds (`lockMs`, `lockMaxMs`, `ttlMs`), but `resendSeconds` is in seconds.
- The file only declares data and a spec. It does not read the YAML or write the generated file.
