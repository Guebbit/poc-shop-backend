---
source: src/app/static-assets.ts
source_sha256: 4cfdb953c8d0af18f42565048477a1db867dbf28f6c136cc286a6ef82ef1409a
context_sha256: 71a6a5b895de7f4014ece68290c73db97ad88c505a433968a311529484426d85
generated_at: 2026-12-14T10:44:14.998871+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/static-assets.ts

## Purpose
Installs the Express handler that serves uploaded images and other public assets from the configured public directory. Static serving is done in-app rather than by a reverse proxy so the safety guarantees stay testable by the project's test suite.

## Key elements
- `installStatic(app: Express): void` — the only export. Mounts `express.static` on the app, rooted at `imageConfig().NODE_PUBLIC_PATH`.
- `FIXED_NAME_CACHE_CONTROL` (private constant) — `'public, max-age=86400'` (one day), used for assets whose names don't change.
- Static options:
  - `dotfiles: 'ignore'` — dotfiles such as `.env` return 404.
  - `index: false` — no directory index or listing.
  - `maxAge: '1y'` with `immutable: true` — the default caching policy.
  - `setHeaders` — sets `Cross-Origin-Resource-Policy: cross-origin` on every file. It also overrides `Cache-Control` to the one-day value for any file whose top-level directory under the root isn't `images`.

## Relationships
- `src/infrastructure/adapters/config.ts` — supplies `imageConfig()`, whose `NODE_PUBLIC_PATH` is the static root.
- `src/app.ts` — the application setup that gets the Express app configured by `installStatic`.
- `docs/understand/defences/files-and-uploads.md` and `docs/understand/defences/disclosure.md` — the defence docs that cover the upload-safety and disclosure rules this file's options (extension-driven content types, dotfile and listing suppression) relate to.
- `package.json` — the manifest that lists the `express` dependency used here.

## Notes
- Safety against serving `text/html` from uploads is not enforced in this file. It relies on upstream code: `resolveUploadFilename` restricts extensions to a closed set, and the stored bytes are verified to match. `express.static` derives `Content-Type` from the extension.
- The `Cross-Origin-Resource-Policy: cross-origin` header is set because helmet's default `same-origin` would block the paired frontend, which loads images from another port.
- Only `images/` gets the immutable one-year policy, because those names are random or content-hashed. Other files, such as the favicon and web manifest, keep their names across edits, so they get a day. `express.static` leaves an existing `Cache-Control` header alone, which is why the override in `setHeaders` works.
- The root is read once, when `installStatic` is called.
