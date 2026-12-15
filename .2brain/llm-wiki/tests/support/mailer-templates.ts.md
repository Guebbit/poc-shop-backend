---
source: tests/support/mailer-templates.ts
source_sha256: 347d6409e5f17f38a6eb621264aadd6bc68db5d0df4a6f179fc7feb1e91fb95c
context_sha256: 399773bdc1e1425e1ab8d25e4236ba1d8469dadbe97ede5e98e08a169d52bf99
generated_at: 2026-12-14T16:02:29.440362+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/mailer-templates.ts

## Purpose
Test-support helper that splits the collected mail template names into a `core` side and a `shop` side. The core suite and the shop suite each use it so that each is held only to its own templates in the "every template has a fixture" census, and neither needs the other's builders.

## Key elements
- `templatesOf(side: 'core' | 'shop'): string[]` is the only export.
  - It reads all module descriptors from `MODULES_ROOT` and maps each module to its tier with `tierOf`.
  - It filters `registeredTemplateNames()` by owning module. Names have the form `<module>.<template>`, so the owner is the part before the first dot.
  - `'shop'` returns templates from modules whose tier is `shop`. `'core'` returns all others, including modules with an unknown tier.

## Relationships
- `src/infrastructure/adapters/mailer.ts`: supplies `registeredTemplateNames()`, the full list of collected templates that gets partitioned.
- `scripts/docs/module-descriptor.ts`: supplies `readAllModuleDescriptors` and `tierOf`, used to decide which modules are `tier:shop`.
- `scripts/modules-on-disk.ts`: supplies `MODULES_ROOT`, the directory the descriptors are read from.
- `tests/unit/infrastructure/adapters/mailer-templates.test.ts`: the core suite that consumes this helper.
- `tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts`: the shop suite that consumes this helper.
- `src/infrastructure/adapters/template-registry.ts` is a graph neighbor, but this file does not import it directly.

## Notes
- Module descriptors are re-read from disk on every call.
- A template whose module has no descriptor entry is treated as non-shop, so it lands on the `core` side.
