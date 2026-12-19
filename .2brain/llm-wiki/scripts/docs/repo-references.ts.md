---
source: scripts/docs/repo-references.ts
generated_at: 2026-12-19T10:42:20.974940+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/repo-references.ts

## Purpose
Shared machinery for deciding whether a path cited in a comment still exists in the repo. It backs both `check-references.ts` (every `docs/*.md` page) and the `.ts`/`.tsx` half of the `local/comment-links` lint rule, so the two checkers agree on what counts as a real path. Policies that differ per caller (markdown `./relative` links via VitePress routing, bare `boilerplate-vue-frontend/...` tokens for the paired repo) stay in `check-references.ts` and `scripts/eslint/comment-links.ts`, built on these primitives.

## Key elements
- `ALLOWED` — list of `{ prefix, reason }` entries for paths that legitimately don't exist in a clean checkout (`tmp/`, `node_modules/`, generated outputs such as the `api.generated/` folder, `.env`, build output, optional per-module files like `service.ts` or `cookies.yaml`, and others). Each entry needs a stated reason.
- `GENERATED_SUFFIXES` (private) — two gitignored-output suffixes (a `.generated.ts` ending and an `asyncapi.public.yaml` ending), accepted wherever they appear in a path.
- `allowed(token)` — true if the token ends in a generated suffix or matches an `ALLOWED` prefix. It also accepts the directory itself (`tmp`) and any directory leading toward an allowed prefix.
- `NOT_A_PATH` — regex of characters (whitespace, glob and quote characters, brackets, `<>`, `…`, and others) that mark a span as prose, a glob, a type, a command, or an elided or placeholder path.
- `trackedTargets(root)` — runs `git ls-files` and returns `{ targets, roots }`:
  - `targets` holds every tail of every tracked path, plus every directory and its tails.
  - `roots` holds the real top-level entries.
  - It skips `.2brain/` mirrors and files deleted from disk but not yet staged.
- `resolves(targets, token)` — tries the token with a set of spellings (no suffix, `.ts`, `.tsx`, `.js`, `.vue`, `.json`, `.yaml`, `.yml`, `.md`, plus an `index.ts` or `index.js` inside a directory) against `targets`.
- `claimsAPath(roots, token)` — true if the last segment looks like a filename with a known extension, or the first segment is a real repo root entry. This keeps things like `text/event-stream` or `try/catch` from being treated as paths.
- `readAliases()` — reads `compilerOptions.paths` from the repo's tsconfig, stripping `//` comment lines before parsing, and returns `{ prefix, target }` pairs.
- `throughAliases(aliases, token)` — rewrites an `@alias/...` token to its real path. Tokens not starting with `@` pass through unchanged. An unclaimed `@scope/name` returns `undefined`, because it is treated as an npm package. Wildcard aliases match by prefix, and bare aliases must match whole. The rest of the function is cut off in the source I was given.
- Re-exports `gitEnvironment` from `../git-base`.

## Relationships
- Imports `gitEnvironment` from `scripts/git-base.ts` (also re-exported) for the environment used when running `git ls-files`.
- Imports `REPO_ROOT` from `scripts/modules-on-disk.ts` to locate the tsconfig it reads aliases from.
- `scripts/docs/check-references.ts` and `scripts/eslint/comment-links.ts` are the two checkers this file serves, per the module doc. `scripts/docs/audit-citations.ts` and `scripts/docs/code-citations.ts` are related citation tooling in the same area.
- Covered by `tests/unit/scripts/docs/repo-references.test.ts`.

## Notes
- Tail-based matching is deliberate: a cited path matches if it is the tail of any tracked path, so docs can cite a bare filename or a partial path without the full path. Tails are precomputed into a `Set` for speed.
- `roots` is computed from the file list, not from `targets`, because `targets` contains tails. Otherwise a nested directory such as `notes` (from `src/modules/notes/model.ts`) would look top-level.
- Adding an `ALLOWED` entry is meant to be an argument, not a mute button. A path with no reason to be absent belongs in the findings.
- A dot-led suffix convention (such as a `.visual.cy.ts` style ending) does not count as a filename, so `claimsAPath` ignores it.
- Aliases are read from the tsconfig at runtime so there is no second copy of the table to go stale.
