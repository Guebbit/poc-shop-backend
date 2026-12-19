---
source: src/app/static-assets.ts
source_sha256: 4cfdb953c8d0af18f42565048477a1db867dbf28f6c136cc286a6ef82ef1409a
context_sha256: 8e0de5bde2ed12da05a91e330e6bf0f125927b597de9dde404889a934cb71fdf
generated_at: 2026-12-19T10:53:23.280504+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/static-assets.ts

## Purpose
Installs Express static file serving for uploaded images and other public assets. It serves them from the app itself instead of a reverse proxy, so the test suite can cover the safety and caching guarantees.

## Key elements
- `installStatic(app: Express): void` is the only export. It mounts one `express.static` handler on the app. The root is `imageConfig().NODE_PUBLIC_PATH`.
- `FIXED_NAME_CACHE_CONTROL` is a private constant, `'public, max-age=86400'` (one day). It is used for assets whose names stay the same across edits, such as the favicon and web manifest.
- `express.static` options:
  - `dotfiles: 'ignore'`, so a file like `.env` returns 404.
  - `index: false`, so there is no directory listing.
  - `maxAge: '1y'` and `immutable: true` as the default caching.
- `setHeaders` does two things:
  - It sets `Cross-Origin-Resource-Policy: cross-origin` on every response.
  - If the file's top-level directory under the root is not `images`, it overrides `Cache-Control` with the one-day value.

## Relationships
- `src/infrastructure/adapters/config.ts` provides `imageConfig()`, which supplies `NODE_PUBLIC_PATH`.
- `src/app.ts` is the app setup file. It is the likely caller of `installStatic` with the Express instance.
- `package.json` is a neighbor in the graph. It is presumably where the `express` dependency comes from.

## Notes
- The safety of serving uploads depends on upstream code. Stored extensions come from a closed set (`resolveUploadFilename`) and the file bytes are verified to match. Because of that, `express.static`, which derives `Content-Type` from the extension, cannot serve `text/html` from an upload path.
- Helmet defaults `Cross-Origin-Resource-Policy` to `same-origin`. This file overrides it to `cross-origin` so a frontend on another port can load the images.
- Only `images/` gets the one-year `immutable` caching, because those names are random or content-hashed. Everything else gets one day. The override works because `express.static` leaves an existing `Cache-Control` header alone.
