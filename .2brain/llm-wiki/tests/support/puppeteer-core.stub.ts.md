---
source: tests/support/puppeteer-core.stub.ts
source_sha256: 1521500a935c5b1a3731a387e8488d0c88ea0f563b82339310b495cf3b368172
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-15T06:41:26.352144+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/puppeteer-core.stub.ts

## Purpose
A test-only replacement for the `puppeteer-core` package, substituted across the whole Jest suite via `moduleNameMapper`. Version 25 of the real package is ESM-only (`type: module`), which can't be parsed under this repo's CommonJS Jest setup. Any suite that reaches `browser`'s `src/modules/browser/services/pdf.ts` transitively, for example through a route table, would fail at parse time instead of failing an assertion. The real package is never needed in tests: CI installs no Chromium, and suites that exercise the adapter mock it themselves.

## Key elements
- `launch` (internal): a function typed `never` that always throws an `Error`. The message says puppeteer-core is stubbed and directs the reader to mock it in the suite that needs it.
- Default export `{ launch }`: matches the real package's default-export shape, so `import puppeteer from 'puppeteer-core'` resolves and `puppeteer.launch` exists.

## Relationships
No graph neighbors. The file is wired in only through the `moduleNameMapper` Jest config.

## Notes
- `launch` throws on purpose instead of returning a fake browser. A test that really needs to render has to opt in by mocking `puppeteer-core` itself. A silent no-op would let such a test pass while asserting nothing.
- Only `launch` is stubbed. Any other `puppeteer-core` API a suite touches is not provided here.
