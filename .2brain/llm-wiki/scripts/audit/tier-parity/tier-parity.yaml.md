---
source: scripts/audit/tier-parity/tier-parity.yaml
source_sha256: 0bf3817a4f5c93573ddc276497d7845acaad56c1a5c64ad0b602e87608af51b3
context_sha256: bf9618bc8517f4e587292ce6eeac8cf49f8e9bbfcb6adc3abf1bdeae4e42c593
generated_at: 2026-12-19T10:37:40.794950+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/tier-parity/tier-parity.yaml

## Purpose
Configuration for the tier-parity audit, which is read by `tier-parity.ts`. The codebase is organised into merge-forward tiers (empty, core, shop). The rule is that files outside `src/modules/` must be identical on every tier, except for differences listed in this file. Only differences that are right by design belong here. Drift is fixed rather than listed, so it stays in the report until it is gone.

## Key elements
- **`tiers`**: the tiers in merge-forward order, each with a `name` and the git `ref` (branch) that holds it in this checkout:
  - `empty` → `main`
  - `core` → `core`
  - `shop` → `demo-shop`
- **`counted`**: paths that differ with the modules by design: `docs/`, `tests/`, `public/`, `cypress/`, `.claude/`, `.2brain/`. They are counted in the report and never listed individually.
- **`allowed`**: a list of permitted differences. Each entry has:
  - `between`: a tier pair, either `[empty, core]` or `[core, shop]`.
  - `path`: a file, or a folder if it ends in `/`.
  - `reason`: why the difference is acceptable.
- Path categories in `allowed`, grouped by comment in the file:
  - Package manifests and docs: `package.json`, the package lock file, `README.md` and `INSTALL.md`.
  - Deploy and service files: `.env-example`, compose files, `docker/`, `k8s/` and some `scripts/setup/` files.
  - GitHub workflows and `dependabot.yml`: GitHub reads these only from `.github/`, so a module cannot own them. The shop's scheduled runs fall on its own days.
  - Demo `scenarios/` and the mutation baseline file.
  - Generated files assembled from module fragments, such as `shared/authorization-keys.generated.yaml`, the `shared/rules/*.generated.yaml` files and the personas files.
  - Shared lists with one row per module: `jest.config.js`, `eslint.config.ts`, `knip.config.ts`, `stryker.json`, `scripts/tool.ts`, the compliance, ASVS and API-standards rule files, `dependency-groups.ts`, `barrel-allowed-sources.ts`, the authorization cases, and the shared-rules `registry.ts`.
  - Files that only a later tier has, because the earlier tiers have no module that uses them. Examples are the alert-rules scripts, `hash-token.ts`, the zammad jest configs and scripts, and the VAT rules and schema.

## Relationships
- `scripts/audit/tier-parity/tier-parity.ts` reads this file as its source of tiers, counted paths and allowed differences. It compares each tier's branch against the next one.

## Notes
- Many entries are repeated per tier pair, with one entry for `[empty, core]` and another for `[core, shop]`, rather than one entry covering both.
- Matching is by exact file path, or by folder prefix when the path ends in `/`.
- Adding an entry is meant only for differences that are right by design. A shared file that a later tier changed, or one that holds a later tier's words, is drift and should be fixed instead.
- Only part of the file was available when this page was written. The `allowed` list continues past the zammad security scripts entry, and anything after that point is not covered here.
