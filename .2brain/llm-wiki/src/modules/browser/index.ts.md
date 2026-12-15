---
source: src/modules/browser/index.ts
source_sha256: 345e81e28b435cd87f334759768394d17d0c815d3b7f6aaff9fb07c902d7e53b
context_sha256: 2a1b36ffe9d4e830210be09611be6559356eceaa6d9788844b58ed3db4f708f9
generated_at: 2026-12-14T12:16:06.531214+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/browser/index.ts

## Purpose
Public barrel for the browser module. It is the only surface sibling modules may import. It re-exports everything from `./services`, and its documentation says the only thing published is `renderHtmlToPdf`.

## Key elements
- `export * from './services'`: the file's only statement. It re-exports the services barrel and has no logic of its own.
- `renderHtmlToPdf`: the module's sole published function, according to the header comment. It is defined in the services layer, not in this file.

## Relationships
- `src/modules/browser/services/index.ts`: the source of the re-export, resolved from `./services`. Whatever it exports becomes the module's public API.
- `src/modules/invoicing/providers/pdf.ts` and `src/modules/invoicing/tests/integration/download.test.ts`: invoicing files linked to this barrel in the dependency graph. As a sibling module, invoicing should reach the browser module only through this file. The file content doesn't show what they import.

## Notes
- **Our own HTML only.** The header comment says Chromium runs with `--no-sandbox` and `--disable-setuid-sandbox`, because a container grants no kernel privileges for its own sandbox. Any HTML from a third party would therefore run unsandboxed. Callers must pass the output of our own templates.
- **Second line of defence.** According to the comment, JavaScript is off and every request except an inline `data:` URL is refused. The comment calls this "a second line, not a licence", so it doesn't make untrusted HTML safe to pass.
- **Wildcard export.** `export *` publishes everything the `./services` barrel exports. The "only `renderHtmlToPdf`" guarantee therefore depends on that barrel staying that narrow.
- **Further reading.** The header links `docs/modules/browser.md#our-own-html-only` and `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel`.
