---
source: tests/support/puppeteer-core.stub.ts
generated_at: 2026-12-14T16:03:38.960958+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/puppeteer-core.stub.ts

## Purpose
A Jest stub that replaces `puppeteer-core` for the entire test suite via `moduleNameMapper`. Version 25 of the package is ESM-only (`type: module`) and can't be parsed by this CommonJS Jest setup. Any suite that transitively reaches `src/modules/browser/services/pdf.ts` (for example through a route table) would fail to parse instead of failing an assertion. The real package is never needed: CI installs no Chromium, and suites that exercise the adapter mock it themselves.

## Key elements
- `launch` (internal): a function typed `never` that always throws an `Error`. The message says puppeteer-core is stubbed in tests and tells the developer to mock it in the suite that needs it.
- Default export `{ launch }`: matches the package's default-export shape, so `import puppeteer from 'puppeteer-core'` resolves.

## Relationships
No graph neighbors. The file is wired in through Jest's `moduleNameMapper` rather than imported directly by other files.

## Notes
- `launch` throws instead of resolving a fake browser on purpose. A test that really needs to render must declare its own mock. A silent no-op would let such a test pass while asserting nothing.
- Only `launch` is stubbed. No other `puppeteer-core` API is provided.
- The file's comments refer to `docs/build/unit-testing.md` (middleware adapter tests section) and to `src/modules/browser/tests/unit/pdf.test.ts` as an example of a suite that supplies its own mock.
