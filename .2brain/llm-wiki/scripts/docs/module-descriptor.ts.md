---
source: scripts/docs/module-descriptor.ts
source_sha256: d74df48661ddd6bf62810a0b99712fd44098baa4bae25862d1cb5a5417260b58
context_sha256: 64741f5d24108bda00fc46bae1caf2f9baec491d4eba7f57c64309136ad938a3
generated_at: 2026-12-14T10:23:50.873521+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/module-descriptor.ts

## Purpose
Provides a single typed reader and Zod schema for a module's `module.yaml`. It is shared by the docs generator that colours the module graph and by the cross-cutting test that checks every descriptor is well-formed. This keeps the two from drifting through separate hand-rolled parses of the same file.

## Key elements
- `TIERS` / `Tier`: the allowed tiers, `empty`, `core` and `shop`.
- `tierOfTags(tags)`: returns the tier named by the single `tier:<tier>` tag. It returns `undefined` if there are none, more than one, or an unknown value.
- `moduleDescriptorSchema`: a strict Zod object, so extra keys are rejected. Its fields are:
  - `summary`: a string.
  - `subdomain`: one of `core`, `supporting` or `generic`.
  - `dependsOn`: an array of strings.
  - `tags`: an array of strings, refined to carry exactly one valid tier tag.
  - `rateLimits`: optional, validated by `rateLimitsBlockSchema`.
  - `jobs`: optional, validated by `jobsBlockSchema`.
- `ModuleDescriptor`: the type inferred from the schema.
- `tierOf(descriptor)`: returns the tier of an already-validated descriptor. It throws if the tags name no single tier.
- `readModuleDescriptor(path)`: reads the YAML file, parses it and validates it with the schema. It throws on a mismatch.
- `readAllModuleDescriptors(modulesRoot)`: returns a record of descriptors keyed by folder name. It covers every folder that contains a `module.yaml`, found with `modulesWith`, in alphabetical order.

## Relationships
- Imports `modulesWith` from `scripts/modules-on-disk.ts` to discover module folders.
- Imports `jobsBlockSchema` and `rateLimitsBlockSchema` from `src/infrastructure/config/shared-rules/jobs.ts` and `rate-limits.ts`. These define the shape of the `jobs` and `rateLimits` blocks.
- Per its own docs, the docs generator (`generate-module-graph.ts`, with `module-catalog.ts` in the same area) and the cross-cutting test (`tests/cross-cutting/module-descriptors.test.ts`) are the consumers.
- Unit tests are in `tests/unit/scripts/docs/module-descriptor.test.ts`.

## Notes
- The tier tag drives `.dependency-cruiser.cjs`'s `core-cannot-reach-shop` rule, which fails closed. A module without a valid tier fails schema validation.
- Tags other than `tier:*` are free-form and informational, and nothing reads them.
- `npm run regenerate` uses the `rateLimits` and `jobs` data to write `<module>/rate-limits.generated.ts` and `<module>/jobs.generated.ts`.
- The `.strict()` schema means a new descriptor field must be added here first.
- `readAllModuleDescriptors` takes `modulesRoot` as an argument, so tests can point it at a scratch copy.
