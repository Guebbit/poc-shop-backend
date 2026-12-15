---
source: scripts/contracts/permission-vocabulary-render.ts
source_sha256: 7cc4c948d9044c5695c139e099d49882f75f929a646973b8a752338c16f99675
context_sha256: a57900c645aa7f2e41f9764a7243a30db5a98677f1d39b79df98e69f2f3a25ed
generated_at: 2026-12-14T10:19:19.927609+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/permission-vocabulary-render.ts

## Purpose
The pure half of the permission-vocabulary generator. It parses the shared authorization YAML document (`authorization-keys.generated.yaml`), validates it, extracts the closed lists (actions, subjects, rule ids, sets, scopes, step-up tiers, subject→action pairs), and renders them as a generated TypeScript module. It does no filesystem access, so tests can exercise it directly. It is a shared script, kept identical by hand in both repos of the pair; it is deliberately not in `SHARED_FILES`.

## Key elements
- `PermissionVocabulary` (interface): the extracted lists, all in declared order (subjects in first-seen order). Fields are `actions`, `subjects`, `ruleIds`, `setNames`, `scopes`, `stepUpTiers`, and `pairs` (a subject→actions record).
- `readPermissionVocabulary(yamlText)`: parses the YAML and validates it. It throws an `Error` when:
  - a list or map is missing or empty;
  - `actions` or `sets` names, or rule ids, repeat;
  - a rule uses an undeclared action, scope, or `stepUp` tier.

  It returns a `PermissionVocabulary`. `actions` is filtered to those carried by at least one rule, so an action no rule uses drops out of the actions union, the subject union, and the pair map together.
- `renderPermissionVocabulary(vocabulary)`: returns the full text of the generated module. It has a "DO NOT EDIT" header and `as const` arrays with derived union types: `PERMISSION_ACTIONS`, `PERMISSION_SUBJECTS`, `PERMISSION_RULE_IDS`, `PERMISSION_SET_NAMES`, `AUTHORIZATION_SCOPES`, `STEP_UP_TIERS`. It also emits the `PERMISSION_PAIRS` map and the `ActionOn<S>` type.
- Private helpers:
  - `stringList` reads a non-empty string list.
  - `mappingKeys` reads the keys of a non-empty mapping.
  - `fieldOfEach` reads a required non-empty string field from each entry of a list.
  - `assertUnique` rejects duplicates.
  - `renderList` emits one const array plus its union type.

## Relationships
- `scripts/contracts/generate-permission-vocabulary.ts` is the impure half of the generator. Going by the "pure half" description, it presumably reads and writes the files and calls these two exports. That file is not shown here.
- `src/infrastructure/object-guards.ts` provides `isPlainObject`, which `mappingKeys` uses to check that `scopes` and `stepUp` are mappings.
- `tests/unit/scripts/contracts/permission-vocabulary-render.test.ts` is the unit test for this file. The file says it is pure so that a test can walk it.
- It depends on the `yaml` package's `parse`.

## Notes
- Validation errors are all prefixed with `authorization-keys.generated.yaml`, and the message names the offending key or value.
- Rules are read through parallel arrays (`ruleActions`, `ruleSubjects`) indexed alongside `raw.rules`. Each rule must have a valid `scope`; `stepUp` is optional.
- The rendered header says `Regenerate: npm run gen:api`.
- Because this copy is maintained by hand in both repos, a change here must be mirrored in the other repo.
