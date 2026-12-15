---
source: tests/unit/scripts/contracts/permission-vocabulary-render.test.ts
source_sha256: 12c1b17affd534625485cb47ebe443c26aecc1984dceda9b984a6c902f83cb65
context_sha256: b951fd4f3523fac0b15681fbd96a36a1c2384f0ea5853a277d2913184ff65f3b
generated_at: 2026-12-14T16:40:53.794446+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/permission-vocabulary-render.test.ts

## Purpose
Unit tests for `readPermissionVocabulary` and `renderPermissionVocabulary` from `scripts/contracts/permission-vocabulary-render.ts`. They verify that a YAML permission document is parsed into a normalized vocabulary, that malformed documents are refused with specific error messages, and that the rendered TypeScript source is correct and deterministic.

## Key elements
- `DOCUMENT` — a small valid fixture (actions `read`/`sweep`, scopes `tenant`/`platform`, stepUp `critical`, three rules over `Order` and `Cart`, sets `OrderOwn`/`CartShopping`). Each refusal test breaks one aspect of it.
- `mapping(key, value)` — helper that emits a YAML mapping whose keys are the given names (values are `x`).
- `yamlOf(overrides)` — serializes `DOCUMENT` merged with `overrides` into the YAML the reader accepts. `actions` and `rules` are written as lists, `scopes` and `stepUp` as mappings, and `sets` as `- name:` entries.
- `describe('readPermissionVocabulary')`:
  - Checks the full output shape: `actions`, `subjects` (first-seen order), `ruleIds` (`action:Subject`), `setNames`, `scopes`, `stepUpTiers`, and `pairs` (subject to actions).
  - A declared action that no rule uses is dropped, so the action list follows the rules.
  - An `it.each` table of refusals, each matched by a regex on the error message: empty or missing `actions`, `scopes`, `stepUp`, `sets` or `rules`; a repeated action, set or rule; and an undeclared action, scope or stepUp tier.
  - Further refusals: an empty document, a non-string in the action list (`list of strings`), and a rule without `subject` (`lacks a \`subject\``).
- `describe('renderPermissionVocabulary')`:
  - Checks that each `export const … = [...] as const;` is emitted with its derived type union. The pairs are `PERMISSION_ACTIONS`/`PermissionAction`, `PERMISSION_SUBJECTS`/`PermissionSubject`, `PERMISSION_RULE_IDS`/`PermissionRuleId`, `PERMISSION_SET_NAMES`/`PermissionSetName`, `AUTHORIZATION_SCOPES`/`AuthorizationScope` and `STEP_UP_TIERS`/`StepUpTier`.
  - Checks the `PERMISSION_PAIRS` map and the `ActionOn<S>` type.
  - Checks that repeated rendering of the same vocabulary gives identical output.

## Relationships
Imports only `readPermissionVocabulary` and `renderPermissionVocabulary` from `scripts/contracts/permission-vocabulary-render.ts`, the module under test. The tests pass its parsed output straight into the renderer.

## Notes
- Assertions on rendered output match exact substrings, including the 4-space indentation and double-quoted strings, so formatting changes in the renderer will fail them.
- `mapping` casts its value to `string[]`. `scopes` and `stepUp` are passed as arrays of names but serialized as YAML mappings.
- The undeclared-stepUp message is expected to contain the value JSON-quoted (`` `"lunar"` ``), unlike the action and scope messages.
