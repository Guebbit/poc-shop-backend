---
source: src/modules/account/rules.schema.ts
<<<<<<< HEAD
source_sha256: 0e93c39eeb2c948efb4233d9f454398343d30f1212710665b6b5cc94d7cdffe1
context_sha256: 6277b53e7bc3f1afb11644d8caa61e5b9910f601b0be8f9824a0038ad1c62f4c
generated_at: 2026-12-14T11:35:01.988929+00:00
=======
generated_at: 2026-12-19T06:18:02.186551+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/rules.schema.ts

## Purpose
<<<<<<< HEAD
Defines the Zod schema for the account module's section of `rules.yaml`, which holds the two-factor lockout and delivered-code limits as data. It also declares what `npm run regenerate` writes from that YAML, via a `GenerateSpec`. The module header says these are numbers and lists that the PHP twin copies.

## Key elements
- `count` (internal): `z.int().positive()`, a positive whole number used for every field.
- `rulesSchema`: a `z.strictObject` (unknown keys are rejected) with a single top-level key, `twoFactor`, which has two groups:
=======
Defines the Zod schema for the account module's section of `rules.yaml`. It also declares what `npm run regenerate` writes from that section. The rules are the two-factor lockout numbers and the delivered-code limits. They are kept as data because a PHP twin copies the same numbers and lists.

## Key elements
- **`count`** (private): a positive whole number, `z.int().positive()`. Every field below uses it.
- **`rulesSchema`**: a `z.strictObject`, so unknown keys are rejected. It has one top-level key, `twoFactor`, with two groups:
>>>>>>> core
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
<<<<<<< HEAD
- `rulesGenerate`: a `GenerateSpec` with one export, `twoFactorRules`. That export uses the `verbatim` shape on the `twoFactor` field, with the description "The two-factor lockout and delivered-code limits." Its `out` path names the generated output file in the account module directory.

## Relationships
- Imports the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts`, which types `rulesGenerate`. It is a type-only import.

## Notes
- Time units are mixed: `lockMs`, `lockMaxMs` and `ttlMs` are in milliseconds, while `resendSeconds` is in seconds.
- Because every object is strict, a new key in `rules.yaml` must be added here first.
- The header points to `docs/understand/shared-rules.md#_3-·-layout` for the layout of the shared-rules system.
=======
- **`rulesGenerate`** (`GenerateSpec`): sets the generated output file path (a `rules.generated.ts` next to this file, in the account module). It has one export, `twoFactorRules`. That export uses the `verbatim` shape and takes the `twoFactor` field as-is.

## Relationships
- Imports the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts`. `rulesGenerate` must conform to that type. The import is type-only.

## Notes
- Time units are mixed. Fields ending in `Ms` are milliseconds, but `resendSeconds` is in seconds.
- The generated output is produced by `npm run regenerate` and shouldn't be edited by hand. Change `rules.yaml` and this schema, then regenerate.
>>>>>>> core
