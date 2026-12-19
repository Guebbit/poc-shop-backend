---
source: tests/support/sitemap-xmllint.stub.ts
source_sha256: c5a88ac34a424ec715e53a9d48711b95bb169ecfc00efe7bb086e9b326448b1f
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T12:41:08.726676+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/sitemap-xmllint.stub.ts

## Purpose
Test stub that replaces the `sitemap` npm package's `xmllint` module for the whole Jest suite, via `moduleNameMapper`. `sitemap` 10 ships ES modules only, and the real module reads `import.meta.dirname` to find its bundled XSD. babel-jest compiles module syntax to CommonJS, where `import.meta` doesn't exist, so the package would fail to parse. The stub avoids that. The real module still loads in production, where Node runs `sitemap` as an ES module.

## Key elements
- `xmlLint`: the only export. It takes no arguments and always returns a rejected promise (`Promise<void>` type) with `Error('xmlLint is stubbed in tests; see tests/support/sitemap-xmllint.stub.ts')`.

## Relationships
The graph lists no neighbors. The file's own comments say it is wired in through Jest's `moduleNameMapper` (the config is not shown here).

## Notes
- The stub rejects instead of resolving, so a test that wants validation must supply its own mock.
- The real `xmlLint` shells out to the `xmllint` binary, and nothing in the suite calls it.
- The real `xmlLint` rejects with `[error]`, but nothing here depends on that shape.
