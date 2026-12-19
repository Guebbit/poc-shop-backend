---
source: scripts/contracts/authorization-roles-assembly.ts
generated_at: 2026-12-19T10:38:30.057933+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/authorization-roles-assembly.ts

## Purpose
Builds the text of `shared/rules/authorization-roles.generated.yaml` from the root YAML file plus one `authorization-roles.yaml` per module. It is pure (it reads files but writes none), so a test can run it over a scratch tree. The script that writes the output is `authorization-roles-bundle`. Merging goes through the `yaml` AST (`parseDocument`) rather than text, so grants land in lists the root already holds, YAML aliases are respected, and comments are kept.

## Key elements
- `assembleAuthorizationRoles({ rootFile, modulesRoot })`: the only export. It parses the root and requires `roles:` (a seq) and `audience:` (a map). It builds a `find(name)` lookup over roles and audiences and reads every module fragment. It then runs the three passes below and returns `GENERATED_HEADER` plus `root.toString({ indent: 4, lineWidth: 100 })`.
- `AuthorizationRolesSources`: the exported input type, with `rootFile` and `modulesRoot`.
- `declareRoles`: splices each module's roles into the root `roles` list, directly after the role named by `after`. It removes the `after` key from the node and sets `spaceBefore`. It throws if a role is declared twice or `after` names an undeclared role.
- `grantSets`: moves a module's granted set entries into the `sets` list of the target role or audience. It checks each set name against the module's own `authorization.yaml`. It throws on these errors:
  - a grant to `system`
  - an undeclared target
  - a set the module doesn't declare
  - a set the target already holds
- `describeHolders`: sets `title` and `description` on roles and audiences. The description is written as a folded block scalar. It throws on an undeclared target or one described by two modules.
- `holds`: checks whether a `sets` list already contains a name.
- `Fragment` and `Holders`: internal types for a read module fragment and for the root's `roles` list plus `find`.

## Relationships
- `scripts/contracts/authorization-roles-bundle.ts`: the script that calls this assembler and writes the generated file. `tests/unit/scripts/contracts/authorization-roles-bundle.test.ts` covers it.
- `scripts/contracts/fragments.ts`: provides `readAuthorizationRolesFragment`, which returns a fragment's data and document, and `readAuthorizationFragment`, which gives the sets a module's own authorization fragment declares.
- `scripts/modules-on-disk.ts`: `modulesWith(modulesRoot, 'authorization-roles.yaml')` lists the modules that have a fragment.
- `tests/unit/scripts/contracts/authorization-bundle.test.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts` are listed as graph neighbors. Nothing in this file shows how they use it.

## Notes
- Pass order matters. All modules' `roles` come first, then all `grants`, then all `describe`. A grant can therefore name a role declared by a module that sorts later alphabetically.
- `system` shares `admin`'s sets list through a YAML alias, so grants go to `admin` and reach `system` with no extra code.
- Every error message starts with `[authorization-roles]` and names the offending file.
- `grantSets` moves a comment placed right under `target:` onto the first granted set. It also sets `sets.flow = false`, because an empty root list written as `[]` can't hold items.
- A module whose fragment file is deleted drops out automatically, since nothing lists modules by hand.
- The output starts with a "GENERATED ... Do not edit" header, placed above the root file's own header.
