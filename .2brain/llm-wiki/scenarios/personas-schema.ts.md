---
source: scenarios/personas-schema.ts
source_sha256: b8cb64b896ffc24c330b232c65510b2d9a73ee81e884683fe590818e369971af
context_sha256: 9b2468cde8a0ecc4984c69d16bc874d024f09f623f80ecf963011044007cfed4
generated_at: 2026-12-14T10:05:55.653599+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/personas-schema.ts

## Purpose
Defines the Zod schema for `shared/scenarios/personas.generated.yaml` and is the single place that reads that file. It exposes the demo login accounts by the persona name the paired frontend's journeys use. It lives under `scenarios/` rather than `src/infrastructure/` because infrastructure must not import `scenarios/`.

## Key elements
- `PERSONA_NAMES` — re-exported from `./persona-names.generated`. It lists the names a journey asks for, in seeding order, and is written by `npm run regenerate` from the merged file.
- `PersonaName` — the union type of those names.
- `personasSchema` — a strict Zod object with:
  - `staffTotpSecret`: the base32 secret seeded into every authenticator-armed account.
  - `accounts`: a strict object with exactly one entry per `PERSONA_NAMES` entry, each validated by the account schema.
- `personas` — the parsed file, loaded with `loadSharedRules('personas.generated', personasSchema, 'scenarios')`.
- Internal, not exported:
  - `accountSchema`: `email`, `username`, `defaultPassword`, `memberships`, `state`.
  - `membershipSchema`: `scope` (`'tenant'` or `'platform'`) and a non-empty `role`.
  - `stateSchema`: `verified`, `active`, `twoFactor`, `authenticator`, `analyticsConsent` (booleans) and `pendingEmail` (a nullable email).

## Relationships
- `src/infrastructure/config/shared-rules/load.ts` supplies `loadSharedRules`, which this file uses to read and validate the YAML.
- `scripts/contracts/generate-shared-rule-schemas.ts` exports `personasSchema` as JSON Schema.
- `scenarios/accounts.ts`, `scenarios/users.ts`, `scenarios/access-model.ts` and `scenarios/config.ts` sit next to it in the graph. This file does not show how they use it.
- `tests/unit/scenarios/personas.test.ts` tests this module. The membership comment says role names are checked against the roles file by that test.

## Notes
- All objects are `strictObject`, so unknown keys are rejected.
- `personas` is loaded as soon as the module is imported.
- `role` is only checked as a non-empty string in the schema. Validity against the roles file is checked elsewhere.
- `PERSONA_NAMES` is generated. If the persona set changes, regenerate it rather than editing it by hand.
