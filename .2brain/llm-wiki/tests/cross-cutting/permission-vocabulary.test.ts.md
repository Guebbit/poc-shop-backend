---
source: tests/cross-cutting/permission-vocabulary.test.ts
source_sha256: 08d455c53c7543804b7777135252b5b74ae048c16e68160ad56bb47473d9315a
context_sha256: ffd37f0bd4339b440f6ef4e545d0fdb08b116829a95ed9f55a528a346790ada1
generated_at: 2026-12-14T15:27:37.767473+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/permission-vocabulary.test.ts

## Purpose
Guards the chain that starts at `shared/authorization-keys.generated.yaml`, the single source of the permission vocabulary. `@api/permission-vocabulary` is generated from that yaml. `src/kernel/permissions.ts`, and through it the Zod schema that validates every key, imports the generated result. The test checks both ends of that chain. Each generated list must match the yaml, and every rule, set and tier the kernel loads must appear in those lists.

## Key elements
- `yaml`: the shared yaml, read from `shared/authorization-keys.generated.yaml` under `REPO_ROOT` and parsed. It is cast to a shape with `actions`, `scopes`, `stepUp`, `rules` and `sets`.
- Test "lists exactly what the shared yaml declares": compares each generated export to the yaml.
  - `PERMISSION_ACTIONS` is the yaml actions that at least one rule carries, in yaml order. Actions no rule uses are dropped, for example when a deployment lacks the module that owns `checkout`.
  - `AUTHORIZATION_SCOPES` is the keys of `scopes`.
  - `STEP_UP_TIERS` is the keys of `stepUp`.
  - `PERMISSION_SET_NAMES` is the names in `sets`.
  - `PERMISSION_RULE_IDS` is `action:subject` for each rule.
  - `PERMISSION_SUBJECTS` is the unique rule subjects.
- Test "carries every rule, set and tier the kernel loaded":
  - `PERMISSION_RULES` ids and `PERMISSION_SETS` names must equal the generated lists.
  - Every rule's action must appear in the yaml actions.
  - No rule may use a `stepUp` value outside `STEP_UP_TIERS`.
- Test "maps each subject to the actions...": every rule's action must be in `PERMISSION_PAIRS[rule.subject]`. The keys of `PERMISSION_PAIRS` must equal `PERMISSION_SUBJECTS`.
- Test "refuses an undeclared pair...": uses `@ts-expect-error` to assert the compiler rejects undeclared pairs, and also checks run-time behavior.
  - `holds(anonymousCaller(), 'checkout', 'Order')` returns `false`.
  - `requirePermission('read', 'Ordr')` throws an error matching `/declare/i`.

## Relationships
- `src/kernel/permissions.ts`: provides `PERMISSION_RULES`, `PERMISSION_SETS` and `anonymousCaller`, which the test compares against the generated vocabulary.
- `src/kernel/ability.ts`: provides `holds`, which the test calls with an undeclared pair.
- `src/kernel/middlewares/authorizations.ts`: provides `requirePermission`, which the test expects to throw for an undeclared subject.
- `tests/support/paths.ts`: provides `REPO_ROOT`, imported as `@tests/paths`, used to locate the yaml.
- `@api/permission-vocabulary`: the generated vocabulary module under test.

## Notes
- The `@ts-expect-error` lines are part of the assertions. If the types stop rejecting those calls, the directive itself becomes a compile error.
- Actions are filtered by rule usage. A yaml action with no rule is intentionally absent from `PERMISSION_ACTIONS`, but the rule-to-yaml check still requires every rule's action to be in the yaml.
