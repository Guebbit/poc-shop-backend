---
source: src/modules/invoicing/templates/documents/logo.svg
source_sha256: f0369036ee141a16df2a4c7452b363b71a1befb8252e6c1c5f6d4421c7f68e95
context_sha256: 06584f99140f9a54b8c20aebb6aa6b28b9f994e5e73fcc14ade25a20c517b6e8
generated_at: 2026-12-14T12:49:19.298122+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/templates/documents/logo.svg

## Purpose
A static SVG logo asset for the invoicing module's document templates. It is a wordmark with a round icon on the left, rendered in two teal/cyan tones. Document templates can use it as the brand image on generated invoices.

## Key elements
- **Root `<svg>`**: `width="577"`, `height="176"`, `viewBox="0 0 577.347 175.894"`, with the SVG and xlink namespaces declared.
- **Dark layer (`#00838f`)**: a group of letter paths and a large rounded icon path. This layer sits slightly offset (about 5px down and right) from the light layer, so it reads as a drop shadow or depth effect.
- **Light layer (`#00bcd4`)**: a second group of the same glyph shapes in a brighter cyan, drawn on top of the dark layer.
- **Paths**: each letter of the wordmark is its own `<path>` with an inline `style="fill:..."`. The wordmark's shapes include a "u", an "e", two "b"-like glyphs, an "i" (stem plus dot) and a "t". The wording is not stated in the file, so this is a reading of the outlines.
- There is no text, script, gradient or external reference. All colors are inline fills.

## Relationships
- `src/modules/invoicing/module.ts` is the only graph neighbor. The file's content does not show how it is loaded, so the module presumably references or registers it as an invoicing asset.

## Notes
- The file is large, mostly because of long path data. Edit it in a vector editor, not by hand.
- Colors are hard-coded inline, so recoloring means changing both fill values, `#00838f` and `#00bcd4`.
- The fixed `width` and `height` attributes give a default size of 577×176. Scaling is controlled through `viewBox`.
