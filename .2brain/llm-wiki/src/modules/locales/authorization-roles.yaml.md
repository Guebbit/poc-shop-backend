---
source: src/modules/locales/authorization-roles.yaml
source_sha256: 17fecc6f43b9108cf22ba294132954d22d599bd992f9cbdc10417e577caf142e
context_sha256: 6f2070b9be9d52d397635f7ac616d0f2b731988f88eb89ae1bbf9b937928eb88
generated_at: 2026-12-14T12:51:39.637774+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/authorization-roles.yaml

## Purpose
Declares which authorization grants each role and audience receives from the `locales` module. Per its header comment, it is merged into `shared/rules/authorization-roles.generated.yaml` by `npm run regenerate`. The authorization model is documented in `docs/understand/authorization-model.md`.

## Key elements
A single top-level `grants` map of role/audience to a list of grant names:

- `manager`, `editor`, `admin`: `LocaleDisplay`, `LocaleManagement`
- `guest`, `unverified`, `customer`: `LocaleStorefront`

## Relationships
- `src/modules/locales/authorization.yaml` is the neighboring authorization file in the same module. The grant names used here (`LocaleDisplay`, `LocaleManagement`, `LocaleStorefront`) are presumably defined there, but this file's content doesn't confirm it.

## Notes
- The header comment says the file is merged into a generated file. Treat `shared/rules/authorization-roles.generated.yaml` as output and edit this source instead. Rerun `npm run regenerate` after changes.
- The back-office roles (`manager`, `editor`, `admin`) hold identical grants. The storefront audiences (`guest`, `unverified`, `customer`) hold only `LocaleStorefront`.
