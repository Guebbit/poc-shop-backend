---
source: scripts/audit/tier-parity/tier-parity.yaml
source_sha256: b6ac4aef010234212e2cd7a2fb455f316704e6e3f4dcb021830caf245202ec6b
context_sha256: bf9618bc8517f4e587292ce6eeac8cf49f8e9bbfcb6adc3abf1bdeae4e42c593
generated_at: 2026-12-15T05:55:42.645992+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/tier-parity/tier-parity.yaml

## Purpose
Configuration for the tier-parity audit, read by `tier-parity.ts`. It defines the codebase tiers (empty, core, shop) and lists the differences allowed between them. The rule is that files outside `src/modules/` must be identical on every tier, except for what this file lists. Only differences that are right by design are listed. Drift is meant to be fixed, not listed, so it stays in the report until it is fixed.

## Key elements
- **`tiers`**: the tiers in merge-forward order, each with a `ref` (the branch that holds it in this checkout):
  - `empty` → `main`
  - `core` → `core`
  - `shop` → `demo-shop`
- **`counted`**: paths that differ by design because of the modules (`docs/`, `tests/`, `public/`, `cypress/`, `.claude/`, `.2brain/`). They are counted in the report and never listed individually.
- **`allowed`**: a list of entries. Each has `between: [tierA, tierB]`, a `path`, and a `reason`. A path ending in `/` is a folder, and any other path is a single file. Entries cover the adjacent pairs `empty`/`core` and `core`/`shop`.

Groups of allowed entries, as organized by comments in the file:
- **Manifests and docs**: `package.json`, `README.md`, `INSTALL.md`. Each tier lists its own scripts, dependencies and modules.
- **Deploy and service files**: `.env-example`, the `compose.*.yaml` files, `docker/`, `k8s/`, and `scripts/setup/environment-file.ts` and `scripts/setup/index.ts` (empty/core only).
- **GitHub workflows**: `zammad-advisories.yml` (the shop only has the zammad module), and `fuzz.yml` and `order-random.yml` (the shop's scheduled runs fall on different days).
- **Scenarios**: `scenarios/` (both pairs). The demo scenarios, their doubles and the mutation baseline belong to the tier's modules.
- **Generated or assembled files**: the `shared/*.generated.*` authorization keys, cookies, frontend-links and personas files, and the personas schema. They follow their module-fragment inputs.
- **Shared per-module lists**: `jest.config.js`, `eslint.config.ts`, `knip.config.ts`, `stryker.json`, the audit rule files, `scripts/docs/dependency-groups.ts`, `scripts/eslint/barrel-allowed-sources.ts`, `scripts/tool.ts`, and the authorization cases and roles.
- **Files only a later tier has**: for example alert-rules scripts and `hash-token.ts` (empty/core), and the zammad scripts and jest configs, `postal-address.ts`, `pubsub.ts` and similar (core/shop). The reason given is that the earlier tiers have no module that reads them.
- **Decided per tier**: `CLAUDE.md` and `scripts/audit/code-shape/SKILL.md` (core/shop), where each tier keeps its own version. The listing continues beyond what is shown here.

## Relationships
- `scripts/audit/tier-parity/tier-parity.ts` reads this file. It uses it to know which branches to compare and which differences to treat as allowed or merely counted.

## Notes
- Most entries are pair-specific. A file that differs on both tier pairs needs two entries, one for `empty`/`core` and one for `core`/`shop`.
- The file comments say the tool compares empty (`main`), core (`core`) and the shop (`demo-shop`). They also say `poc-shop-backend` is what is checked out here.
- Adding an entry is the exception. Differences that come from a later tier changing a shared file, or from a shared file holding a later tier's words, are supposed to be fixed rather than allow-listed.
