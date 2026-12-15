---
source: src/modules/browser/services/index.ts
source_sha256: f513b22ad4af73dad783d9dfc095f1e741063cdf72683b79cf2a36c188009d2e
context_sha256: 247ee0d22e075df92fe9eccbf5b637a15ef8e85511f968ec5ee8b30b668f705d
generated_at: 2026-12-14T12:16:23.158950+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/browser/services/index.ts

## Purpose
Barrel file for the `browser` module's services. It exposes `renderHtmlToPdf`, which its header comment describes as "the one call other modules make", so other modules have a single import point and don't reach into `./pdf` directly.

## Key elements
- `renderHtmlToPdf`: re-exported from `./pdf`. It renders HTML to a PDF. The implementation is not in this file.

## Relationships
- `src/modules/browser/services/pdf.ts`: defines `renderHtmlToPdf`, which this file re-exports.
- `src/modules/browser/index.ts`: a neighbor in the dependency graph. The file's content doesn't show how the two interact.

## Notes
- The file has no logic of its own, only a re-export. Add new service exports here if they should be part of the module's public surface.
- The header comment points to `docs/modules/browser.md#renders` for more documentation.
