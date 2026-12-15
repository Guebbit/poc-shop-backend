---
source: scripts/docs/check-references.ts
source_sha256: 4cabb9ab656369f9a771c8d33b8a9252a7787d791903e13ca0257e3817be6567
context_sha256: b248107425d85fc09d2c72326d2019d10791bb54414f89c5fa847f8d98a32cec
generated_at: 2026-12-14T10:21:46.677312+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/check-references.ts

## Purpose
A CLI (`tsx`, run via `npm run check`) that sweeps the docs pages (`docs/**/*.md`) and verifies that every file path they claim in inline code spans actually exists in the repo (or in the paired frontend repo). `docs:build` rejects dead links. This script rejects dead facts. It also enforces minimum-size floors so a sweep that silently reads nothing cannot pass.

## Key elements
- `MIN_PAGES` (90) and `MIN_REFERENCES` (300): floors set just under the current tree size. They are raised as the docs grow and never lowered to make a run pass.
- `IGNORE_LINE` (`<!-- doc-paths:ignore -->`): a line containing this marker is skipped, for lines that deliberately name an absent path.
- `PEER_DIRECTORY`: the basename of `DEFAULT_FRONTEND_PATH`. Paths starting with it are resolved against the paired repo.
- `Finding`: a `{ page, token }` pair for one unresolved claim.
- `toPath(span)`: normalizes a code span into `{ path, anchor? }`. It rejects non-paths, URLs, relative `./` and `../` paths, and HTTP routes starting with `/`. It strips `:line` or `:name` locators, trailing punctuation, and trailing slashes. It keeps the `#anchor`.
- `tokenOf(span, aliases, roots)`: runs `toPath`, then applies aliases (`throughAliases`), `claimsAPath` and `allowed`, and returns a `Claim` or nothing.
- `isReal(claim, own, peer, anchorsOf)`: checks that the path resolves. For a peer-repo path it resolves against the peer, or skips the check if there is no peer checkout. If the claim has an anchor, it also checks that the target `.md` page has a matching heading slug. Anchors on non-page targets go unchecked.
- `scanPage(markdown, context)`: goes line by line over a page's backtick spans. It returns `tokens` (claims that resolve) and `findings` (claims that don't).
- `brokenLinkAnchors(page, markdown, anchorsOf)`: finds Markdown links with a `#anchor` (to another page or to the same page) whose anchor matches no heading in the target. It skips fenced code blocks and external or non-`.md` targets.
- `anchorPageFor(pages)`: maps every path suffix of each docs page to its full path, so a claim's spelling can be looked up directly.
- `scriptNamesIn(directory)`: reads the `scripts` keys from a `package.json`, or returns none if the file is absent.
- `deadScriptFindings(pages, peerRoot)`: uses `missingScripts` to flag `npm run` claims that match no script in this repo or the peer. It is skipped when the peer has no scripts or no checkout.
- `run()`: orchestrates the sweep and returns the exit code. It builds aliases, tracked targets and roots, and lists docs pages via `git ls-files docs`. It keeps a per-page heading-slug cache and scans every page, counting references. The visible content ends partway through the page loop.

## Relationships
- `repo-references.ts`: supplies the core resolution primitives: `ALLOWED`, `allowed`, `NOT_A_PATH`, `trackedTargets`, `resolves`, `claimsAPath`, `readAliases`, `throughAliases` and `gitEnvironment`.
- `code-citations.ts`: supplies `headingSlugs` (used for anchor checks), plus `anchorlessSeeTags` and `deadCodeCitations`.
- `audit-citations.ts`: supplies `AUDIT_FLOORS`, `belowAuditFloor` and `deadAuditCitations`, the sweep of the audit skills and registries under `scripts/audit/`.
- `document-facts.ts`: supplies `missingFrontMatter` and `missingScripts`. `missingScripts` is used by `deadScriptFindings`.
- `modules-on-disk.ts`: supplies `REPO_ROOT`, imported as `ROOT`.
- `scripts/pairing/paired-frontend-path.ts`: supplies `resolveFrontendPath` and `DEFAULT_FRONTEND_PATH` for locating the paired repo.
- `scripts/git-base.ts`: a graph neighbor, but no use of it is visible in the provided portion.
- `tests/unit/scripts/docs/document-facts.test.ts`: a related test of `document-facts`.
- `tests/unit/scripts/mutation/ci/waves.test.ts`: a graph neighbor, but no interaction is visible in the provided portion.

## Notes
- If no peer checkout exists (a bare clone or a worktree), cross-repo path checks and `npm run` script checks are skipped rather than failed.
- Anchor lookups cover only `docs/**/*.md` pages, not every tracked `.md` file. This avoids resolving a source-file citation with an anchor against the generated `.2brain/llm-wiki/…` mirror of that source file.
- Heading slugs are cached per page, so heavily linked pages are parsed once per sweep.
- The file's header points to the documentation-style page's section "what-check-docs-references-sweeps" for what is swept and why.
