---
source: src/modules/browser/config.ts
source_sha256: f5a5c51416ad2a555949ce9d7b8cbf0b670846c9027666b38de470e1ed91c8a1
context_sha256: 91fe2a76d16cf8459d6de453760029b64a7f8e785597ef4ca7e51c330949a356
generated_at: 2026-12-14T12:15:52.927005+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/browser/config.ts

## Purpose
Declares the configuration for the browser module: the path to the Chromium binary that `puppeteer-core` launches (it ships no browser of its own). The value is read per call by `src/modules/browser/services/pdf.ts`, so tests can point it at a different binary.

## Key elements
- `browserConfig` — the module's config, built with `defineConfig({ name: 'browser', shape: {...} })`.
  - `PUPPETEER_EXECUTABLE_PATH` — a `text` field that defaults to `/usr/bin/chromium-browser`.

## Relationships
- `src/infrastructure/config/define.ts` — provides `defineConfig`, which builds `browserConfig`.
- `src/infrastructure/config/fields.ts` — provides the `text` field helper used to declare `PUPPETEER_EXECUTABLE_PATH`.
- `src/modules/browser/services/pdf.ts` — reads the config on each call, per the module doc comment.
- `src/modules/browser/module.ts` — a graph neighbor of this file. The file content doesn't show how the two interact.

## Notes
- The doc comment says the Docker image carries the Chromium binary exactly when this module's folder is in the tree, and that `docker/Dockerfile` tests for it. The default path assumes the binary is installed at that location.
- The doc comment links to `docs/modules/browser.md#renders`.
