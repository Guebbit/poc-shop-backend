---
source: src/modules/access/domain/index.ts
source_sha256: e3c8596de7ec85005f9c657c96d3d4f0ad1af48d78fbfa44761f0a7aa561aec6
context_sha256: af659e445d49e136ab9b998cd56abc75f9c42b689c119340bced135a519f371d
generated_at: 2026-12-14T11:22:28.412327+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/domain/index.ts

## Purpose
Barrel file for the Access module's domain layer. It re-exports the protection rules so other modules (`users` and the money modules) can ask them without a lookup. Per the file's header, this layer holds pure rules only, and lint guarantees it is free of Express, Mongoose and every tier.

## Key elements
- `mayChangeAccount`: re-exported from `./protection`. It is the only export here.

## Relationships
- `src/modules/access/domain/protection.ts`: defines `mayChangeAccount`, which this file re-exports.
- `src/modules/access/index.ts`: a neighbor in the dependency graph, presumably the module's public entry point. The visible content doesn't show how it uses this file.
- `src/modules/access/services/protection.ts`: a graph neighbor. The visible content doesn't show the nature of the link.
- `src/modules/access/tests/unit/protection.test.ts`: a graph neighbor, most likely a unit test of the protection rules.

## Notes
- The domain layer must stay free of Express, Mongoose and tier imports. This is enforced by lint, and the header points to `docs/understand/domain-layer.md#the-rule-enforced-by-lint`.
- New domain rules should be exported through this barrel.
