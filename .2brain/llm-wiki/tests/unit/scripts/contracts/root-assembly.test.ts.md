---
source: tests/unit/scripts/contracts/root-assembly.test.ts
source_sha256: c190ad60e30e11eaae5c47230f9464e2fb81998ff94939397912b9a74485817c
context_sha256: 3cb5f31ff18f33558bac42cdfdaa4821760d298ced209b6d1218538099a7e353
generated_at: 2026-12-14T16:41:39.787127+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/root-assembly.test.ts

## Purpose
Unit tests for `assembleRoot` and `pathRefFor` from `scripts/contracts/root-assembly.ts`. They check how module fragments are merged into a root OpenAPI YAML document: paths, tags, tag groups, conflict detection and comment preservation.

## Key elements
- `ROOT`: a fixture root document with an `openapi` version, an `Alpha` tag that has a description, an `x-tagGroups` entry `Core`, a `/` system path, and a `# ---------- system ----------` comment. It has no module paths.
- `alpha` and `widgets`: sample `ModuleFragment` objects, each with a `section`, `paths` and `tags`.
- `assembled(fragments)`: runs `assembleRoot(ROOT, fragments)` and parses the YAML result with `yaml`.
- `groupsOf(fragments)`: returns the assembled `x-tagGroups` as `[name, tags]` pairs.
- `describe('assembleRoot')` covers these behaviors:
  - Module paths and tags are appended after the root's own, in the order given. Each module path becomes a `$ref` built by `pathRefFor`.
  - Two modules claiming the same path throw an error naming both. A module claiming a path the root already owns also throws.
  - The root's own path content and a tag it already describes are kept, as are the root's comments.
  - A root with no `paths` map throws.
  - A fragment's `declaredTags` supply tag descriptions. A tag that is only used, not declared, is listed bare. A declared tag appears even if no operation uses it.
- `pathRefFor` is tested for JSON-pointer escaping: `~` becomes `~0` and `/` becomes `~1`. The result is `../../src/modules/<section>/openapi.yaml#/paths/...`.
- The `tag families` tests cover how tags are grouped:
  - The root's `Core` seed group is kept.
  - A declared tag's `x-family` names its group.
  - Without an `x-family`, the group is the module's `tier`, capitalized (`shop` becomes `Shop`).
  - A tag borrowed by a second module appears only in the group of the module that declares it.

## Relationships
- Imports `assembleRoot`, `pathRefFor` and the `ModuleFragment` type from `scripts/contracts/root-assembly.ts`, which is the code under test.
- `src/modules/locales/tests/contract/api.contract.test.ts` is a neighbor in the graph. This file does not import it or share any code with it.

## Notes
- The tests assert on the parsed YAML, except the comment-preservation test, which checks the raw output string.
- Fixtures are inline and abstract (`alpha`, `widgets`), not the real module definitions.
