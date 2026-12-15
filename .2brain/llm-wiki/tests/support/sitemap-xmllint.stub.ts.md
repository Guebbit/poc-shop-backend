---
source: tests/support/sitemap-xmllint.stub.ts
generated_at: 2026-12-14T16:06:23.251044+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/sitemap-xmllint.stub.ts

## Purpose
A test stub that replaces the `sitemap` npm package's `lib/xmllint.js` for the whole Jest suite, via `moduleNameMapper`. `sitemap` 10 is ES-modules-only, and the real file reads `import.meta.dirname` to locate its bundled XSD. babel-jest compiles module syntax to CommonJS, where `import.meta` doesn't exist, so the package would fail to parse. Production is unaffected: Node runs `sitemap` as a native ES module and loads the real file.

## Key elements
- `xmlLint()`: stand-in for the real `xmlLint`, which shells out to the `xmllint` binary. It takes no arguments and always returns a rejected promise (`Promise<void>`) with `Error('xmlLint is stubbed in tests; see tests/support/sitemap-xmllint.stub.ts')`.

## Relationships
No graph neighbors. The file is wired in only through the Jest `moduleNameMapper` configuration (not shown here), which redirects the `sitemap` package's `lib/xmllint.js` to it.

## Notes
- Rejecting instead of resolving is deliberate. A test that wants to exercise validation must supply its own mock.
- The real `xmlLint` rejects with an `[error]` shape. Nothing in this stub reproduces or relies on that shape.
- Nothing in the suite is expected to call `xmlLint`.
