---
source: src/modules/browser/services/pdf.ts
source_sha256: ba0a4918ca486cf4c92c02189d276fb538b59dc4a5765202efe8644e4fa7fc2a
context_sha256: 171d987846c9cb024f83a30d5d46e36db5ddbf517f5a86c99bc2eeb0b4efd7de
generated_at: 2026-12-14T12:16:45.829628+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/browser/services/pdf.ts

## Purpose
Renders already-built HTML (invoices, reports) to a PDF using headless Chromium via `puppeteer-core`, which expects an externally installed browser binary. Each render launches its own browser. The file adds concurrency limiting, a bounded wait queue, a per-render timeout, per-render temp HOME cleanup, and a shutdown hook so exiting processes don't orphan Chromium.

## Key elements
- `renderHtmlToPdf(html, pdfOptions?)`: the main entry point. It returns a `Promise<Uint8Array>` and defaults to A4 portrait (`DEFAULT_PDF_OPTIONS`). It runs the render inside a slot and tracks it in `inFlight`.
- `settleRenders(timeoutMs)`: waits up to `timeoutMs` for all in-flight renders. It delegates to `settleWithin` and is meant for shutdown.
- `MAX_WAITING_RENDERS` (10): the maximum number of renders allowed to queue for a slot.
- `RENDER_TIMEOUT_MS` (30,000): the total time budget for one render (launch, load, print). It is also passed as the puppeteer launch `timeout`.
- `RenderTimeoutError`: thrown when a render exceeds the budget. It has a fixed message.
- `refuseNonDataRequest(request)`: exported request interceptor that refuses every page request except an inline `data:` URL. This blocks SSRF via injected `<img>` or `<link>` tags. The visible part of the file doesn't show it being wired up.
- Internal helpers:
  - `launchOptions(home)`: builds the launch config at call time. It sets the executable path from `browserConfig().PUPPETEER_EXECUTABLE_PATH`, sets `HOME` to the per-render directory, and adds the flags `--no-sandbox`, `--disable-setuid-sandbox` and `--disable-dev-shm-usage`.
  - `acquireSlot` / `releaseSlot` / `withRenderSlot`: a small counting semaphore. `MAX_CONCURRENT_RENDERS` is 2. `withRenderSlot` rejects with `ServiceBusyError` when all slots are busy and the queue is full.
  - `renderOnce`: creates the temp HOME with `mkdtempSync`, launches the browser, runs `withDeadline(browser, printIn(...))`, then calls `removeHome`.
  - `withDeadline`: races the render against the timeout and closes the browser either way. On timeout it closes the browser without awaiting it.
  - `removeHome`: deletes the temp HOME and logs a warning instead of throwing if that fails.

## Relationships
- `src/infrastructure/runtime/settle.ts`: `settleWithin` backs `settleRenders`.
- `src/infrastructure/runtime/busy.ts`: supplies `ServiceBusyError`, thrown when the queue is full. Per the code comment, it maps to a 503 with `Retry-After`.
- `src/infrastructure/adapters/logger.ts`: the `logger` export is used to log a warning when HOME cleanup fails.
- `src/modules/browser/config.ts`: `browserConfig()` provides `PUPPETEER_EXECUTABLE_PATH`.
- The neighbors `src/modules/browser/module.ts`, `src/modules/browser/services/index.ts`, `src/modules/invoicing/providers/pdf.ts` and the tests (`src/modules/browser/tests/unit/pdf.test.ts`, `src/modules/browser/tests/unit/shutdown.test.ts`, `src/modules/invoicing/tests/integration/download.test.ts`) are in the dependency graph. The visible part of this file doesn't show how they use it. Their names suggest that the invoicing provider calls the renderer and that `shutdown.test.ts` covers `settleRenders`.

## Notes
- `--no-sandbox` is only safe because the rendered HTML is the app's own templates. Don't pass untrusted HTML through it.
- `HOME` is redirected to a throwaway directory because the production image has a read-only filesystem, and Chromium's crashpad handler fails at launch without a writable home. The directory is deleted after each render so crash dumps don't persist.
- Config is read inside `launchOptions` at call time so tests can change the executable path after import.
- A refused render (queue full) never held a slot, so it doesn't release one.
- A render that times out rejects with `RenderTimeoutError`. A cleanup failure never replaces the render's own result or error.
- The concurrency cap and queue are per process. The cap exists because each render launches a full browser using hundreds of MB.
- The code comments say a pooled long-lived browser would be the next step if this becomes a hot path.
