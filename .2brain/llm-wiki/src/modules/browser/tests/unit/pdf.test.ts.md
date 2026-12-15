---
source: src/modules/browser/tests/unit/pdf.test.ts
source_sha256: c425ce30f602789d2eb14acb2119eb705a595ebc3c2f6667cea9bff0f9bf351d
context_sha256: 8465ee316a0ae3c278cf2df5a54a53a212398d25bcf1d0cd169fb8fb53ec13dc
generated_at: 2026-12-14T12:17:03.085022+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/browser/tests/unit/pdf.test.ts

## Purpose
Unit tests for the HTML → PDF renderer in `src/modules/browser/services/pdf.ts`. `puppeteer-core` is mocked, so no Chromium is launched or installed. The tests cover decisions that can only be seen from outside the renderer: when the browser binary path is resolved, the sandbox and container flags, `waitUntil: 'load'`, and closing the browser in a `finally` even when a render fails. The header says a leaked Chromium per failed invoice would exhaust the container.

## Key elements
- **Mocks:** `pdf`, `setContent`, `close`, `setJavaScriptEnabled`, `setRequestInterception`, `on`, `newPage` and `launch` are `jest.fn` stand-ins for the puppeteer browser and page. `puppeteer-core`'s default export is mocked so that `launch` delegates to the `launch` mock.
- **Logger mock:** `@infrastructure/adapters/logger` is replaced with `loggerMock = { warn }`, exposed through a getter (the comment points to `mailer-dispatch.test.ts`).
- **`node:fs` mock:** `rmSync` is wrapped around the real implementation so one case can make it throw once. Every other call deletes for real.
- **`lastLaunchOptions()`:** returns the options from the most recent `launch` call (`executablePath`, `args`, `env`).
- **`make(url)`:** builds a request double with `url`, `abort` and `continue` mocks.
- **Test groups under `describe('renderHtmlToPdf')`:**
  - **The browser it launches:**
    - `PUPPETEER_EXECUTABLE_PATH` is read at call time. When it is unset, the path falls back to `/usr/bin/chromium-browser`.
    - Both `--no-sandbox` and `--disable-setuid-sandbox` are passed, along with `--disable-dev-shm-usage`.
    - Each render gets its own `HOME` under `tmpdir()`. That `HOME` is removed after success and after failure.
    - If removal fails, the render still resolves and `logger.warn` is called with `home` and `error`.
    - The rest of the environment, such as `PATH`, is preserved.
  - **The render:**
    - HTML goes in through `setContent` with `{ waitUntil: 'load' }`.
    - JavaScript is disabled.
    - Request interception is enabled and `refuseNonDataRequest` is registered on `'request'` before `setContent` runs.
    - `refuseNonDataRequest` continues `data:` URLs and aborts `http:` and `file:` requests.
    - At most two browsers run at once, with 5 renders requested.
    - The default PDF options are `{ format: 'A4' }`, and caller-supplied options replace them.
    - The render resolves with the PDF bytes.
    - Each call gets its own browser launch and page.
  - **Teardown:** `close` is called once after a successful render and after `newPage` rejects. The file continues beyond what is shown here.

## Relationships
- **`src/modules/browser/services/pdf.ts`:** the code under test. It supplies `renderHtmlToPdf`, `refuseNonDataRequest`, `settleRenders` and `RenderTimeoutError`.
- **`src/infrastructure/runtime/busy.ts`:** supplies `ServiceBusyError`, imported for use in cases further down the file.
- **`tests/support/environment.ts`** (imported as `@tests/environment`): supplies `setEnvironment`, used to set or unset `PUPPETEER_EXECUTABLE_PATH`.
- **`src/modules/account/tests/unit/family-liveness.test.ts`:** listed as a graph neighbor, but the visible portion shows no direct interaction.

## Notes
- Mock factories and the `jest.mock` calls sit above the imports. Jest hoists `jest.mock`, and the mock stand-ins are defined before the module under test is imported.
- The concurrency test overrides `launch` with a counting implementation and restores the default afterwards, so it relies on that manual reset.
- The HOME-removal-failure test deletes the leftover directory itself, because the mocked `rmSync` threw.
- `waitUntil: 'load'` is asserted explicitly even though it matches puppeteer's default. The test aims to catch a future change to that default that would print blank assets.
