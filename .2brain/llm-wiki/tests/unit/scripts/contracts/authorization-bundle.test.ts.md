---
source: tests/unit/scripts/contracts/authorization-bundle.test.ts
source_sha256: d97cda3aab0b8c334fd400a16eca91407c3ebea6fbeda3f27020390957ef386c
context_sha256: acb39eb2738a7f4989a21da11542287504e05ea7136e06e8d6914f75fb304afd
generated_at: 2026-12-14T16:38:25.368738+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/authorization-bundle.test.ts

## Purpose
Unit tests for `assembleAuthorizationKeys`, the script step that splices per-module `authorization.yaml` fragments (actions, rules, sets) into a root authorization file at three marker comments. Each test builds a throwaway directory tree and checks the assembled text or the error thrown.

## Key elements
- `ROOT`: a root YAML fixture with the markers `# %AUTHORIZATION_ACTIONS%`, `# %AUTHORIZATION_RULES%` and `# %AUTHORIZATION_SETS%`, in the order the real file has them.
- `CORE`: the kernel fragment. It has one rule and no actions of its own.
- `fragment(module, actions?)`: builds a module's `authorization.yaml`, with an optional `actions:` block plus one rule and one set named after the module.
- `assemble(modules, root?, preferred?)`: writes the root, kernel and module files into a temp directory, then calls `assembleAuthorizationKeys({ rootFile, kernelFile, modulesRoot, preferred })`.
- `beforeEach` / `afterEach`: create and remove a temp directory with `mkdtempSync` and `rmSync`.

Test cases:
- Verbs and their reason comments are spliced after the root's own verbs, in the order given by `preferred`, with no `%AUTHORIZATION` markers left.
- A verb declared by two fragments with the same reason appears once.
- A verb declared with different reasons throws, and the message names both files.
- A fragment with no `actions:` block works, and a root with no module verbs works.
- A root file missing the actions marker throws.
- Malformed `actions:` blocks throw. The cases are an inline `# reason` after a verb, an `actions:` block placed after `rules:`/`sets:`, a verb declared twice in one fragment, and a reason comment with no verb under it.

## Relationships
- Imports only `scripts/contracts/authorization-assembly.ts` and exercises `assembleAuthorizationKeys` directly.
- The other graph neighbors are not imported or called in this file: `asyncapi-section-fragments.ts`, `authorization-roles-assembly.ts`, `frontend-links-assembly.ts`, `openapi-extensions.ts`, `root-assembly.ts` and `src/infrastructure/adapters/log-scrub.ts`.

## Notes
- The tests use the real filesystem under `os.tmpdir()`, not mocks.
- The tests accept `/each reason a comment above its verb/` for three different malformed cases. Those cases are an `actions:` block after `rules:`, a duplicate verb within one fragment, and an orphan reason.
- Section order follows the `preferred` list, so test results depend on the order passed to `assemble`.
