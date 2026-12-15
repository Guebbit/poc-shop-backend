---
source: scenarios/config.ts
source_sha256: 82d903e501f493b18806b6f21ddae25bd822ece624a979a88431472d000b739f
context_sha256: 7762453cd13be6af403af0f1925a3a74b0cf7b5e65b804c79ee6747c2a7da942
generated_at: 2026-12-14T10:03:57.476515+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/config.ts

## Purpose

Defines the config slices for the demo seeder and demo webhook sink: the `NODE_SEED_*` variables, each with a committed, public fallback, and the sink's address. These are read through the shared config layer, so a blank value counts as unset. They are not part of the app's boot gate, because the seeder is a script and production sets none of these variables.

## Key elements

- `seedPasswordsConfig`: a `defineConfig` slice named `scenario-seeds`. It declares one sensitive `text` field per seed account password, defaulting to that account's `defaultPassword` from the personas data. It also declares `NODE_SEED_STAFF_TOTP_SECRET`, the authenticator secret shared by all armed accounts, defaulting to `personas.staffTotpSecret`.
  - The fixed accounts are admin, user, editor, moderator, unverified, twoFactor, pendingEmail, banned, secondUser, manager, support and operator.
  - Accounts declared by modules (`MODULE_PERSONA_NAMES`) get variables generated through `passwordVariable`.
- `seedPasswords()`: returns `Record<PersonaName, string>`. For every name in `PERSONA_NAMES` it gives the env override or else the committed default, read through `passwordVariable(name)`.
- `demoSinkConfig`: a `defineConfig` slice named `scenario-webhook-sink`, with a single `NODE_WEBHOOK_DEMO_SINK_URL` text field and no default.
- Internal helpers:
  - `passwordVariable`: converts a camelCase persona name to `NODE_SEED_<UPPER_SNAKE>_PASSWORD`, so `twoFactor` becomes `NODE_SEED_TWO_FACTOR_PASSWORD`.
  - `seedPassword`: builds a `text` field with `sensitive: true` and the given fallback.

## Relationships

- `src/infrastructure/config/define.ts` supplies `defineConfig`, and `src/infrastructure/config/fields.ts` supplies `text`.
- `scenarios/personas-schema.ts` supplies `personas` (the account passwords and the TOTP secret) and the `PersonaName` type.
- `scenarios/webhooks.ts` is a neighbor, and the doc comment on `demoSinkConfig` says the seeder reads it for the subscription it writes. The file's content does not show how `accounts.ts` or `webhooks.ts` import from here.
- The doc comment on `demoSinkConfig` also names the development doubles as readers, which exempt the sink's origin from the SSRF address check.

## Notes

- The password fallbacks are public on purpose. According to the file's comments, `scenario:apply` refuses to run outside development or test, which keeps these credentials away from any database other than a developer's or CI's.
- Module-declared account variables are built with `Object.fromEntries` and cast to a template-literal key type. `moduleNames` is retyped as `readonly PersonaName[]` because the generated list is `readonly []` in a build with no such module.
- `seedPasswords()` reads every account, fixed or module-declared, through `passwordVariable`, so no special empty record is needed when there are no module accounts.
- Production code should never read `demoSinkConfig`.
