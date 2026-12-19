---
source: scripts/docs/dependency-groups.ts
<<<<<<< HEAD
source_sha256: 02167c27333e07557de2d1054c461aa5af416e76aae2c63f465f53abdef56262
context_sha256: 13284e95a708187dfbfeb85b2b8eee1dc709608b99af0c0d93733832119490b1
generated_at: 2026-12-14T10:22:08.679217+00:00
=======
source_sha256: a48605b31e9424eba0d2e23ef11bb80938ac957f3ae087a60a7a36c814902ea1
context_sha256: 13284e95a708187dfbfeb85b2b8eee1dc709608b99af0c0d93733832119490b1
generated_at: 2026-12-19T06:04:28.977683+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/dependency-groups.ts

## Purpose
<<<<<<< HEAD
Holds the hand-maintained half of `docs/reference/package-dependencies.md`: which family each npm package belongs to, why it's there, and where to read more. The other half of that page (which packages exist and which modules import them) is derived by `generate-dependency-map.ts`, so it is deliberately not typed here.

## Key elements
- `DependencyGroup` (interface): `name` (table heading), `purpose` (one line), `readMore` (docs link text), `match` (package names or `prefix*` globs).
- `RUNTIME_GROUPS`: families of code that runs in production. These are HTTP core, Security and auth, Persistence, Cache and messaging, Email/rendering/media, Observability, i18n, and Declared config.
- `DEV_GROUPS`: build, lint, test and docs tooling that is never shipped. These are TypeScript toolchain, Type definitions, Testing, Deeper testing, Linting and formatting, Architecture, Code-shape audit, Commit hygiene, Contracts and codegen, Docs site, and Maintenance.
- `matchesGroup(packageName, patterns)`: returns true if the name equals a pattern exactly, or starts with the prefix of a pattern ending in `*`. Only a trailing `*` is supported.

## Relationships
- `generate-dependency-map.ts` is the consumer. It uses these group lists and `matchesGroup` to sort packages into the generated tables, and adds the import data itself.
- A package that matches no group and is imported by more than one module appears in the page's "Ungrouped" table. It does not fail anything.
- A package that matches no group and is imported by exactly one module is intentionally left out of the groups. The generator lists it under that module instead.

## Notes
- To add a package, add its exact name, or a glob like `@opentelemetry/*` or `@types/*`, to the right group's `match` array.
- `purpose` strings often record why an unusual dependency is present. Examples are `mongodb` being imported only as a type, `tsx` running in production, and `semver` comparing Zammad advisory ranges.
- Some `readMore` values are `—` where there is no docs page.
- The file has a `#!/usr/bin/env tsx` shebang but only exports data and a helper. Nothing runs when it is executed.
=======
This file holds the hand-maintained half of `docs/reference/package-dependencies.md`. It records which family each package belongs to and why it's there. The generator, `generate-dependency-map.ts`, derives everything else on that page, such as which packages exist and who imports them. Keeping that data out of this file stops it from drifting.

## Key elements
- **`DependencyGroup`** is an interface with four fields. `name` is the table heading. `purpose` is a one-line description. `readMore` is a docs link, or `—` when there is none. `match` is a list of package names or `prefix*` globs.
- **`RUNTIME_GROUPS`** lists the families that run at request time in production:
  - HTTP core
  - Security and auth
  - Persistence
  - Cache and messaging
  - Email, rendering, media
  - Observability
  - i18n
  - Declared config
- **`DEV_GROUPS`** lists build, lint, test and docs tooling that is never shipped:
  - TypeScript toolchain
  - Type definitions
  - Testing
  - Deeper testing
  - Linting and formatting
  - Architecture
  - CI workflow check
  - Code-shape audit
  - Commit hygiene
  - Contracts and codegen
  - Docs site
  - Maintenance
- **`matchesGroup(packageName, patterns)`** returns true if any pattern matches. A pattern ending in `*` is a prefix match, and any other pattern must equal the package name exactly.

## Relationships
- `generate-dependency-map.ts` is the consumer named in the header comment. It derives the package list and import ownership and combines them with these groups. The code in this file does not import or call the generator.
- The header comment says a package that matches no group and is imported by more than one module appears in the page's "Ungrouped" table. A package imported by exactly one module and matching no group is listed under that module instead.

## Notes
- `matchesGroup` supports only a trailing `*`, as in `@opentelemetry/*`. It does not do general glob matching.
- Unmatched packages are never an error. The comment says this is deliberate ("visible beats silent").
- To make a single-module package show up in a group's table, add it to that group's `match`. Otherwise the generator lists it under its owning module.
- Some `purpose` texts explain why an unusual package is present. Examples are `tsx` being a production dependency, and `mongodb` being imported only as a type.
- The file starts with a `#!/usr/bin/env tsx` shebang.
>>>>>>> core
