---
source: tests/support/sitemap-xmllint.stub.ts
generated_at: 2026-12-15T06:41:42.552765+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/sitemap-xmllint.stub.ts

## Purpose
Test stub that replaces the `sitemap` package's `xmllint` module (its `lib/xmllint.js`) for the whole test suite, via Jest's `moduleNameMapper`. `sitemap` 10 is ES-module-only, and the real module reads `import.meta.dirname` to locate its bundled XSD. babel-jest compiles module syntax to CommonJS, where `import.meta` doesn't exist, so the package would fail to parse. The stub removes that module from the test build. In production, Node loads the real module as an ES module.

## Key elements
- `xmlLint()` is the only export. It takes no arguments and always returns a rejected `Promise<void>`. The error message is `xmlLint is stubbed in tests; see tests/support/sitemap-xmllint.stub.ts`.

## Relationships
No graph neighbors. The stub is wired in only through the `moduleNameMapper` setting, which this file doesn't show. The mapping replaces the `sitemap` package's `xmllint` module for every test.

## Notes
- The stub rejects instead of resolving, so a test that needs XML validation must supply its own mock.
- The real `xmlLint` shells out to the `xmllint` binary. Nothing here calls it, and the stub never runs that binary.
- The real function rejects with an `[error]` shape. The stub doesn't copy that shape, and nothing reads it.
