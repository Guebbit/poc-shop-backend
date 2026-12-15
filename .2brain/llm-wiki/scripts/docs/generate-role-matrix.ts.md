---
source: scripts/docs/generate-role-matrix.ts
source_sha256: e1213bca74a4bf34341b9a4d12cd26332620ce7d213c0eb59aea8af1c7ec04ca
context_sha256: 412707f1643e9f8642175ef70137874f30401d8ccd8441ab8316c60216b63da0
generated_at: 2026-12-14T10:23:27.141495+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/generate-role-matrix.ts

## Purpose
A `tsx` script that generates the *effective* role matrix in `docs/use-the-shop/start.md`, plus a "who can do what" table on each module's own page under `docs/modules/`. It rewrites only the content between marker comments, leaving surrounding prose untouched. With `--check` it reports drift instead of writing, which is how `complete` runs it. The tables exist because the answer can't be reliably derived by eye: `admin` holds most tenant sets by name, and every signed-in caller is a customer first.

## Key elements
- `checkOnly`: `hasFlag('check')`. Switches between reporting drift and rewriting.
- `PAGE`, `START`/`END`: the target page and the `<!-- role-matrix:start/end -->` markers.
- `MODULE_START`/`MODULE_END`: the `<!-- permissions:start/end -->` markers on module pages.
- `Persona` / `personas`: the table rows. They are the audience roles (`guest`, `unverified`, etc.) followed by the `PRESET_ROLES` staff presets, each as a `customer`-audience account. `system` is excluded because it duplicates `admin`.
- `modules`: the table columns, one per module that declares a rule, in declaration order.
- `callerFor(persona)`: builds a `Caller` with `keysInScope` and `assembleCaller`. It does not use `callerInScope`, which needs an `AuthContext`.
- `codes`, `heldActions`, `cell`: one-letter action codes (`r c u d x s o`). Uppercase means an unconditioned rule, lowercase means a condition narrows it, and `—` means nothing. Implied actions from `IMPLIED_ACTIONS` also count. Actions without a code are written out in full.
- `legend()`: a key that lists only the codes and actions the table actually prints.
- `effectiveTable()` / `body()`: the markdown role×module table, plus the explanatory prose and legend that go between the markers.
- `pageOf(module)` / `modulesByPage()`: map modules to docs pages. `core` maps to `locales`.
- `STEP_UP_MARKS` / `ruleCell(rule, caller)`: per-rule cell. It shows `—` or `✅`, then ` own` if the conditions mention `$caller`, then a step-up tier mark (`⚡c` critical, `⚡s` sensitive).
- `moduleBody(pageModules)`: one row per rule, with its bundling sets, a column per persona, a "Credential" column, and the rule's description. Credential is ✅ only for tenant-scoped rules with no step-up and `credential !== false`.

## Relationships
- `@kernel/permissions` supplies `PERMISSION_RULES`, `PERMISSION_SETS`, `PRESET_ROLES`, `AUDIENCE_NAMES`, `IMPLIED_ACTIONS`, `keysInScope` and `assembleCaller`.
- `@kernel/ability` supplies `heldRules`. All "what may this role do" answers go through it, so the script has no expander of its own.
- `./marker-block` provides `applyMarkerBlocks`, which rewrites the marker-delimited blocks.
- `../modules-on-disk` provides `REPO_ROOT`.
- `../cli` provides `hasFlag`.
- `../fail-script` provides `failScript`.
- `@types` supplies the `AuthorizationScope` and `Caller` types.

## Notes
- The role *declarations* are hand-written prose sourced from `shared/rules/authorization-roles.generated.yaml`, not generated here. This file only generates the effective tables.
- The generated caller uses the placeholder `'generated'` for its ids, and is never `system`.
- Module rule descriptions come from `src/modules/*/authorization.yaml` (per the generated footnote text).
- The `operator` row is described as outside the tenant, so it is empty in tenant modules, and `admin` cannot reach observability either.
