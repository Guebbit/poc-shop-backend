---
source: scripts/docs/generate-audit-actions.ts
source_sha256: d96e25b2a629a595c932cf48a707aca896f005839fa0a7a66c0b6a02b9f32976
context_sha256: 895d587c25f7ab1b60b17a73f698f4a049d31687e8beecfd4a9ce836fb79a705
generated_at: 2026-12-14T10:22:25.531017+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/generate-audit-actions.ts

## Purpose
A `tsx` script that generates the audit action reference table in `docs/understand/events-and-logging.md`. It rewrites only the block between `<!-- audit-actions:start -->` and `<!-- audit-actions:end -->` and leaves the surrounding prose untouched. With `--check` it reports drift instead of writing, which is how `complete` runs it. The committed page acts as the regression guard: a renamed or added action shows up as a diff in review. Structural checks (uniqueness, dotted convention, every module accounted for) live in a separate cross-cutting test, and this page covers the vocabulary.

## Key elements
- `checkOnly`: set from `hasFlag('check')`.
- `MODULES_ROOT`, `PAGE`, `START`, `END`: the modules directory, target doc, and marker strings.
- `DeclaredAction` / `AuditActionRow`: an action's `owner`, `varName`, `key` and wire `value`. The row type adds `targetType`.
- `walk(directory)`: recursively lists `.ts` files, skipping `tests/` directories.
- `readModuleActions(file)`: dynamically imports a module's `audit.ts` and finds the export by shape (an object whose values are all strings), since export names vary. Import failures propagate, so a broken module fails the generator.
- `collectDeclaredActions()`: combines `coreAuditActions` (owner `infrastructure`) with every module's `audit.ts` actions, found via `modulesWith`.
- `TARGET_WINDOW` (300 chars) and `TARGET_FIELD` (`targetType:` or `entity:` followed by a quoted literal): the text-scanning heuristic for target types.
- `targetTypesOf(identifier, sources)`: finds each `varName.KEY` reference in the `src/` sources. It looks ±300 chars around the reference for a target literal and collects the distinct values.
- `targetTypeCell(types)`: renders `—` for none, `` `x` `` for one, and `(varies: …)` with sorted values for several.
- `actionTable(rows)`: builds a Markdown table (Module, Action, Value, Target type), sorted by owner then key.
- `main()`: collects actions, reads sources, builds the rows, and calls `applyMarkerBlocks`. Its result is assigned to `process.exitCode`.

## Relationships
- `src/infrastructure/observability/audit.ts`: imports `coreAuditActions`, the three app-level `security.*` actions.
- `scripts/docs/marker-block.ts`: `applyMarkerBlocks` does the marker-delimited rewrite or check, with the label `audit-actions` and drift subject "the audit vocabulary".
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT` and `modulesWith(MODULES_ROOT, 'audit.ts')`.
- `scripts/cli.ts`: supplies `hasFlag`.
- `scripts/fail-script.ts`: `failScript` is the top-level rejection handler.
- `tests/unit/scripts/mutation/ci/waves.test.ts` is a graph neighbor, but nothing in this file shows how it interacts with it.

## Notes
- Target types are read from source text rather than declared anywhere, so they are best-effort. An action chosen by a same-file helper and read back at a call site outside the 300-char window is left as `—` rather than risk a wrong attribution.
- `—` also appears legitimately for the `security.*` actions (no object) and for generic helpers that take the target at runtime.
- Two shapes are handled: an ordinary `recordAudit` call where `targetType:` follows the action, and the `createDeleteController` spec where `entity:` precedes `auditAction:`.
- A module's export is matched by shape, so an `audit.ts` that exports more than one all-string object would match the first one found.
