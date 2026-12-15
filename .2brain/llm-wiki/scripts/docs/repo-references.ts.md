---
source: scripts/docs/repo-references.ts
generated_at: 2026-12-15T05:58:43.766798+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/repo-references.ts

## Purpose
Shared machinery for deciding whether a path cited in a comment still exists in this repo. It backs both `check-references.ts` (every `docs/*.md` page) and the `.ts`/`.tsx` half of `local/comment-links` (every source comment), so the two checkers agree on what counts as a real path. Policies that differ between the callers (VitePress `./relative` routing for markdown, the paired `boilerplate-vue-frontend/...` repo, and so on) stay in those callers, built on the primitives here.

## Key elements
- `ALLOWED`: list of `{ prefix, reason }` entries for paths that legitimately don't exist in a clean checkout. Examples are `tmp/`, `node_modules/`, generated files (the `api.generated/` folder, the generated AsyncAPI types file, the root AsyncAPI bundle), optional per-module files (`service.ts`, `emails.ts`, `cookies.yaml`, and others), `.env`, and build output (`dist/`, the built VitePress site). Each entry must carry a reason.
- `allowed(token)`: true if the token ends in one of two generated-file suffixes (a `.generated.ts` ending or an `asyncapi.public.yaml` ending) or matches an `ALLOWED` prefix. A match means the token equals the prefix directory, starts with the prefix, or is a directory on the way to the prefix.
- `NOT_A_PATH`: regex for characters that mark a span as prose, glob, type, placeholder, elided path (`…`) or command rather than one real path.
- `trackedTargets(root)`: runs `git ls-files` and returns `{ targets, roots }`.
  - `targets` holds every tail of every tracked path, plus every directory and its tails.
  - `roots` holds the real top-level entries.
  - It skips `.2brain/` mirrors and files deleted from disk but still listed by git.
  - The set-based design exists for speed.
- `resolves(targets, token)`: tries the token with each extension spelling in `SPELLINGS` (no suffix, `.ts`, `.tsx`, `.js`, `.vue`, `.json`, `.yaml`, `.yml`, `.md`, plus an `index.ts` or `index.js` inside the token as a directory) against `targets`. This lets module specifiers resolve.
- `claimsAPath(roots, token)`: true if the last segment looks like a filename (a known extension and a non-dot-led stem), or the first segment is an actual repo root entry. Examples that it rejects are `text/event-stream` and `try/catch`.
- `readAliases()`: reads `compilerOptions.paths` from the repo's TypeScript config and returns `{ prefix, target }[]`. It strips whole-line `//` comments first because the file is JSONC.
- `throughAliases(aliases, token)`: rewrites an `@alias/...` token to its real path. It returns `undefined` for unclaimed `@scope/name` tokens (npm packages), and non-`@` tokens pass through unchanged. Wildcard aliases match by prefix and bare aliases must match whole.
- `gitEnvironment`: re-exported from `../git-base`.

## Relationships
- Imports `gitEnvironment` from `scripts/git-base.ts` (also re-exports it) and `REPO_ROOT` from `scripts/modules-on-disk.ts`, which it uses to locate the TypeScript config.
- `scripts/docs/check-references.ts` and `scripts/eslint/comment-links.ts` are the two checkers named in the module doc. Each layers its own policy on these primitives.
- `scripts/docs/audit-citations.ts` and `scripts/docs/code-citations.ts` are graph neighbors. The file's content doesn't show how they use it.
- `tests/unit/scripts/docs/repo-references.test.ts` is the direct unit test. The other neighbors (`src/infrastructure/adapters/cache.ts`, `tests/unit/scripts/mutation/ci/waves.test.ts`) are related only through the dependency graph. Nothing visible in this file's content shows how.

## Notes
- Adding an `ALLOWED` entry is meant to be an argument, not a mute button. A path with no reason to be absent belongs in the findings.
- The `.2brain/` filter prevents a stale mirror `.md` page from vouching for a deleted source file, since `.md` is one of the accepted spellings.
- `roots` is built from the file list rather than from `targets`, because `targets` contains tails and would make a nested directory like `notes` look top-level.
- A dot-led suffix convention (such as a double-extension test suffix) is deliberately not treated as a filename, because the filename check is anchored on the last path segment.
- The alias table is read from the TypeScript config rather than copied, to avoid a stale second copy.
