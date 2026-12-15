---
source: scripts/docs/repo-references.ts
generated_at: 2026-12-14T10:24:21.214102+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/repo-references.ts

## Purpose
Shared machinery for deciding whether a path cited in a comment still exists in this repo. It backs both `check-references.ts` (every `docs/*.md` page) and the `.ts`/`.tsx` half of the `local/comment-links` lint rule (every source comment), so the two checkers agree on what counts as a real path. Caller-specific policies stay in the callers: markdown's `./relative` routing (VitePress) and bare `boilerplate-vue-frontend/...` tokens live in `check-references.ts`, and the `.ts` comment policy lives in `scripts/eslint/comment-links.ts`.

## Key elements
- **`ALLOWED`**: list of `{ prefix, reason }` entries for paths that legitimately don't exist in a clean checkout. Examples: `tmp/`, `node_modules/`, generated outputs (the `api.generated/` directory, `src/types/asyncapi.generated.ts` and its bare-name form), optional per-module files (`service.ts`, `emails.ts`, `cookies.yaml`), build output (`dist/`, the built VitePress site and its cache under `docs/.vitepress/`), `.env`. Every entry must carry a reason.
- **`GENERATED_SUFFIXES`** (private): two gitignored-output suffixes, one for generated TypeScript and one for the public AsyncAPI yaml. They are matched by tail, since a prefix can't name them.
- **`allowed(token)`**: true if the token ends in a generated suffix or matches an `ALLOWED` prefix. A match means the token equals the prefix (minus its trailing `/`), starts with the prefix, or is a directory on the way to the prefix.
- **`NOT_A_PATH`**: regex of characters (whitespace, glob, bracket, quote, `<`/`>`, `…`, etc.) that mark a span as prose, a glob, a type or a command rather than a single path.
- **`trackedTargets(root)`**: runs `git ls-files` and returns `{ targets, roots }`. `targets` is a Set of every tail of every tracked path, plus every directory on the way and its tails. `roots` is the set of real top-level entries. It skips `.2brain/` and files deleted from the tree but not yet staged.
- **`SPELLINGS`** (private) and **`resolves(targets, token)`**: check an extensionless token against the bare token, several extensions (`.ts`, `.tsx`, `.js`, `.vue`, `.json`, `.yaml`, `.yml`, `.md`) and `index.ts`/`index.js` inside a directory of that name.
- **`claimsAPath(roots, token)`**: decides whether a token is claiming a path in this repo at all. It must either end in a real filename (known extension, non-empty stem, checked on the last segment) or start with a real root directory.
- **`readAliases()`**: reads `compilerOptions.paths` from the root TypeScript config (comments stripped, since it is JSONC) into `{ prefix, target }` pairs.
- **`throughAliases(aliases, token)`**: rewrites an `@alias/…` token to its real path. A token not starting with `@` passes through unchanged. An unclaimed `@scope/name` returns `undefined`, treated as an npm package. Wildcard aliases match by prefix, bare ones only by exact match.
- **`gitEnvironment`**: re-exported from `../git-base`.

## Relationships
- Imports `gitEnvironment` from `scripts/git-base.ts` (also re-exports it) and uses it as the env for `git ls-files`.
- Imports `REPO_ROOT` from `scripts/modules-on-disk.ts` to locate the root TypeScript config.
- Consumed by `scripts/docs/check-references.ts` and `scripts/eslint/comment-links.ts`, the two checkers named in the header. `audit-citations.ts` and `code-citations.ts` are also graph neighbors in `scripts/docs/`, but how they use this file isn't visible in the shown content.
- Tested by `tests/unit/scripts/docs/repo-references.test.ts`.

## Notes
- Tail-set lookup is deliberate. The sweep asks thousands of questions against thousands of files, and a hash lookup replaces tens of millions of string comparisons.
- A slash alone doesn't make a token a path (`text/event-stream`, `try/catch`, `grafana/loki`). This is why `claimsAPath` requires a filename or a real root segment, and the root set is read from the tree so new top-level directories need no edit.
- A dot-led suffix convention (for example a visual-test suffix) is not treated as a filename.
- `.2brain/` is excluded from the tracked set so a stale mirror `.md` page can't vouch for a deleted source file.
- Add to `ALLOWED` only with a real reason, since an entry hides a finding.
