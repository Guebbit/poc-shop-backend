---
source: shared/scenarios/schemas/personas.generated.schema.json
source_sha256: cd52f0c969147e752c73ea4516382f5f38ddc466b3707fe8e5ce28cfc02d1d18
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T10:41:35.779220+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/scenarios/schemas/personas.generated.schema.json

## Purpose
A generated JSON Schema (draft 2020-12) describing the shape of the "personas" scenario data: a staff TOTP secret plus a set of named test accounts. It lets tooling validate persona definitions (email, credentials, memberships, account state) before they are used in scenarios. The `.generated` name suggests it is produced from another source rather than edited by hand.

## Key elements
- **`staffTotpSecret`**: required-style string field, `minLength: 1`.
- **`accounts`**: object keyed by persona name. Visible personas are `admin`, `user`, `editor`, `moderator`, and `unverified`. The content shown is cut off partway through `unverified`, so any further personas are not documented here.
- **Per-account fields** (identical across the visible personas):
  - `email`: string with `format: email` and a strict regex `pattern`.
  - `username`: non-empty string.
  - `defaultPassword`: non-empty string.
  - `memberships`: array of `{ scope, role }`. `scope` is an enum of `tenant` or `platform`, and `role` is a non-empty string.
  - `state`: object with booleans `verified`, `active`, `twoFactor`, `authenticator` and `analyticsConsent`. It also has `pendingEmail`, which is an email string or `null`.
- **Strictness**: `additionalProperties: false` and `required` lists are set on the membership, state and account objects, so every listed field must be present and unknown keys are rejected.

## Relationships
No graph neighbors are listed, so no dependencies or consumers are visible from the dependency graph.

## Notes
- The account schema is repeated in full for each persona instead of using `$ref`/`$defs`. This is typical of generator output. Changes should be made in the generating source, not here, or they will be overwritten.
- The email `pattern` is duplicated in every `email` and `pendingEmail` definition.
