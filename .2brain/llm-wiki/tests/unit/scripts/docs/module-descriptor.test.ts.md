---
source: tests/unit/scripts/docs/module-descriptor.test.ts
source_sha256: 890da0d477fd8c6e11171e92380adcd9f09398f2694bc7e23f8c0ef0d7165a13
context_sha256: fe85df010c54de3c601ef3aa494dac681ac7a2e77400ca05d06f1ff600de212d
generated_at: 2026-12-14T16:43:31.826615+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/docs/module-descriptor.test.ts

## Purpose
Unit tests for the module descriptor schema in `scripts/docs/module-descriptor.ts`. They pin down which descriptor shapes are accepted and rejected, in particular the rule that every module declares exactly one tier tag.

## Key elements
- `MINIMAL`: the smallest valid descriptor (`summary`, `subdomain`, `dependsOn: []`, `tags: ['tier:core']`). Most tests build their inputs by spreading it.
- `moduleDescriptorSchema` tests:
  - The minimal descriptor parses unchanged, so the optional declarations may be absent.
  - A missing `summary` is rejected. The test comment gives the reason: the docs list is generated from it.
  - Free-form tags are allowed beside the tier tag, and a non-string tag is rejected.
  - `tier:empty`, `tier:core` and `tier:shop` are each accepted as the one tier.
  - A descriptor is rejected if it has no tier tag, two different tier tags, the same tier tag twice, an unknown tier (`tier:warm`), or an empty tag list. The test title says this keeps the core/shop wall aware of each module's side.
  - An unknown key such as `noSummary` is rejected, so typos aren't silently ignored.
- `tierOf` test: `tierOf({ tags: ['money', 'tier:shop'] })` returns `'shop'`.

## Relationships
Imports `moduleDescriptorSchema` and `tierOf` from `scripts/docs/module-descriptor.ts`, the only module under test. The file contains no other dependencies.

## Notes
- The top comment marks the `docs/…` strings in this file as checker inputs rather than citations. This presumably keeps the repo's docs citation checker from treating them as real references.
- Tests use `safeParse(...).success` for rejection cases and `parse` where the parsed output is compared.
