---
source: scripts/contracts/authorization-roles-assembly.ts
generated_at: 2026-12-14T10:14:54.663396+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/authorization-roles-assembly.ts

## Purpose
Builds the text of `shared/rules/authorization-roles.generated.yaml` from a root file plus one `authorization-roles.yaml` per module. It is pure (reads inputs, returns a string), so tests can run it over a scratch tree. The script that writes the file is `./authorization-roles-bundle`. Merging goes through the `yaml` AST rather than text, so grants land in lists the root already holds, `system`'s alias to `admin`'s list keeps working, and comments are preserved.

## Key elements
- `assembleAuthorizationRoles({ rootFile, modulesRoot })`: the only export. Parses the root, requires `roles:` (a sequence) and `audience:` (a map), reads each module fragment, runs the three passes below, and returns `GENERATED_HEADER` plus `root.toString({ indent: 4, lineWidth: 100 })`.
- `AuthorizationRolesSources`: input interface (`rootFile`, `modulesRoot`).
- `declareRoles`: splices each module's declared roles into the root `roles:` list directly after the role named by `after`. It deletes `after` from the node and sets `spaceBefore`. It throws if a role is declared twice or its `after` target is unknown.
- `grantSets`: moves a module's grants into the `sets:` lists of the target role or audience. It throws on:
  - a grant to `system`;
  - an unknown target;
  - a set the module's own `authorization.yaml` doesn't declare;
  - a set the target already holds.
  
  It also moves a comment that sits under `target:` onto the first set, and sets `sets.flow = false` so an empty `[]` can take items.
- `describeHolders`: sets `title` and `description` (as a folded block scalar) on named roles and audiences. It throws on an unknown target or when two modules describe the same one.
- `holds`, `find`, `Fragment`, `Holders`: small helpers and types. `find` looks a name up in the roles list, then in `audience`.

## Relationships
- `./fragments`: supplies `readAuthorizationRolesFragment` (parsed data plus YAML document for each fragment) and `readAuthorizationFragment` (reads a module's `authorization.yaml`, used for the set names a module may grant).
- `../modules-on-disk`: `modulesWith(modulesRoot, 'authorization-roles.yaml')` lists the modules that have a fragment.
- `./authorization-roles-bundle`: the script that calls this assembly and writes the generated file.
- `authorization-bundle.test.ts` and `authorization-roles-bundle.test.ts`: tests in the dependency graph that exercise this area.
- `tests/unit/scripts/mutation/ci/waves.test.ts`: in the dependency graph. Its exact interaction isn't visible in this file.

## Notes
- Passes run in a fixed order: all modules' roles first, then all grants, then all descriptions. A grant can therefore name a role declared by a module later in the alphabet.
- Every error is prefixed `[authorization-roles]` and names the offending file.
- A module deleted from disk drops out automatically, since nothing lists modules by hand.
- A grant to `admin` also reaches `system` through the root's YAML alias, with no extra code.
- `grantSets` pushes the fragment's own YAML nodes (`granted.items[index]`), not copies, so their comments carry over.
