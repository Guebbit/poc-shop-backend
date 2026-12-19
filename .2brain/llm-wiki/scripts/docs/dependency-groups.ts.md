---
source: scripts/docs/dependency-groups.ts
source_sha256: 0a78c73ff20657b8be22faf4deab196f2103ca988ec6a61d90f607f091361de0
context_sha256: 13284e95a708187dfbfeb85b2b8eee1dc709608b99af0c0d93733832119490b1
generated_at: 2026-12-19T10:41:33.560765+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/dependency-groups.ts

## Purpose
Holds the hand-maintained half of `docs/reference/package-dependencies.md`. It records which family each npm package belongs to, why it's there, and where to read more. Which packages exist and who imports them are derived by `generate-dependency-map.ts`, so they aren't kept here.

## Key elements
- `DependencyGroup` (interface): one family, with `name` (table heading), `purpose` (one line), `readMore` (docs link or `—`) and `match` (exact package names or `prefix*` globs).
- `RUNTIME_GROUPS`: families for code that runs in production.
  - HTTP core
  - Security and auth
  - Persistence
  - Cache and messaging
  - Email, rendering, media
  - Observability
  - i18n
  - Declared config
- `DEV_GROUPS`: families for tooling that is never shipped.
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
- `matchesGroup(packageName, patterns)`: returns true if the name equals a pattern exactly. It also returns true if a pattern ends in `*` and the name starts with the text before the `*`.

## Relationships
- `generate-dependency-map.ts` is the sibling generator. The header comment names it as the source of everything on the page that isn't kept here. It uses these groups to classify packages.
- Per the header comment, a package that matches no group and is imported by more than one module goes to the page's "Ungrouped" table. A package that matches no group and is imported by exactly one module is listed under that module instead.

## Notes
- Matching is only exact name or trailing `*` prefix. No other glob syntax is supported, and `*` is only recognised at the end of a pattern.
- Some entries carry long `purpose` text that records why a package is present, for example `mongodb` being imported only as a type and `tsx` being used in production.
- Some groups use `readMore: '—'` because no docs page applies.
- Adding a package to a group is the way to avoid an "Ungrouped" entry. A package that matches nothing is not an error, only visible on the page.
- The file has a `#!/usr/bin/env tsx` shebang, but it only exports data and a helper and does nothing when run.
