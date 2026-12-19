---
source: src/modules/invoicing/templates/documents/logo.svg
source_sha256: f0369036ee141a16df2a4c7452b363b71a1befb8252e6c1c5f6d4421c7f68e95
context_sha256: 358123b9abd2a2f3d4a47b6e9dad49bf1b1faf5bfd38c6d371ea20ddd0003a39
generated_at: 2026-12-19T11:33:55.868371+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/templates/documents/logo.svg

## Purpose
A static SVG logo (577×176, `viewBox="0 0 577.347 175.894"`) for use in invoicing document templates. It is a wordmark made of a rounded "swirl"/"d"-style emblem followed by lowercase lettering, drawn in a two-tone teal palette.

## Key elements
- **Root `<svg>`**: fixed `width="577"` and `height="176"`, with the SVG and xlink namespaces declared.
- **Shadow layer** (`#00838f`, dark teal): a `<g>` of letter paths, plus a separate emblem path. Each is offset a few pixels down and to the right of the foreground copy, which gives a drop-shadow or depth effect.
- **Foreground layer** (`#00bcd4`, light teal): a second `<g>` of letter paths that repeat the same shapes. Letters seen include "u", "e", two "d"-like glyphs, "i" and "t".
- **Styling**: each path sets its colour inline with `style="fill:..."`. There are no CSS classes, gradients, `<defs>`, text elements or embedded images in the visible content.

## Relationships
- `src/modules/invoicing/openapi.yaml` is the only graph neighbor. The visible SVG content has no reference to it, so the link is probably only that the API spec or the document templates reference the logo asset. The SVG content doesn't confirm how.

## Notes
- Colours are hardcoded (`#00838f`, `#00bcd4`). Rebranding means editing every path's `style` attribute.
- The shapes are raw path data, not live text, so the wordmark can't be edited as text and doesn't depend on fonts.
- The file is minified onto very few lines, so diffs will be noisy.
