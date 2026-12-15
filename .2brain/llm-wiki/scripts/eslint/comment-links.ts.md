---
source: scripts/eslint/comment-links.ts
source_sha256: 0c92a6a30bfa73efa2786bf80fdda036847209522a20c6d8aed670c3d165a045
context_sha256: daff9a26dfeb1145749d4cfc829951355cbc799c840941a7fef335ecadad5cdd
generated_at: 2026-12-14T10:24:35.666725+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/eslint/comment-links.ts

## Purpose
Defines an ESLint rule, `commentLinks`, that flags stale file references in comments. Any comment that cites a `.ts`/`.tsx` file which does not exist is reported, so a renamed or removed file does not leave a comment pointing at nothing. Comments are not in the AST, so the rule scans the comment token stream from `context.sourceCode.getAllComments()`.

## Key elements
- `commentLinks`: the exported rule, built with `ESLintUtils.RuleCreator.withoutDocs`. It has type `problem`, takes no options, and reports a single message ID, `stale`. On `Program`, it scans every comment and reports each unresolved reference at the comment's location. The report data holds the offending `reference`.
- `URL_LIKE`: a regex that matches URLs (`scheme://…`, `www.…`). URLs are blanked out of the comment text before scanning, so links to external `.ts` files are exempt.
- `TS_SEGMENT` / `TS_REFERENCE`: build the regex that matches a `.ts`/`.tsx` path. A path segment is either an ordinary word or a `<placeholder>`. Placeholders are part of the regex, so a path like `src/modules/<name>/module.ts` is captured whole rather than split.
- `targets()` / `targetsCache`: a lazy, module-level cache of `trackedTargets(ROOT)`. The repo's tracked files are read once per lint run.
- `resolvesTsReference(reference, filename)`: decides whether a reference is valid:
  - A reference containing `<` always passes.
  - A `./` or `../` reference is resolved with `existsSync` against the directory of the file being linted.
  - Anything else passes if `claimsAPath` says it does not claim a path, if `allowedPathPrefix` allows it, or if `resolves` finds it among the tracked files.

## Relationships
- `scripts/docs/repo-references.ts`: supplies the shared matching machinery (`allowed`, `trackedTargets`, `resolves`, `claimsAPath`). The same machinery is used to check citations in `docs/*.md`, per the file's header.
- `scripts/modules-on-disk.ts`: provides `REPO_ROOT`, passed to `trackedTargets`.
- `scripts/eslint/index.ts`: a graph neighbor of this file, presumably where the rule is registered. The file content does not show this.
- `tests/unit/scripts/eslint/comment-links.test.ts`: the unit test for this rule.

## Notes
- Markdown or plan-doc references in comments are deliberately not checked. The header explains that a pattern broad enough to catch every way a doc can be named would refuse ordinary prose, and one matching a filename would miss a bare name.
- Relative references are resolved against the linted file, but all other references are matched by suffix against git-tracked files. A gitignored-but-real file is accepted only if the shared `allowed` exceptions list it (for example a generated client).
- The tracked-file cache is never invalidated within a process, so files added mid-run are not seen.
