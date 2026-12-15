---
source: src/modules/sitemap/config.ts
source_sha256: 780639e4fc1867b765c4b781b4a21df26d857e3fc56258f2c455b5c15568a621
context_sha256: 971e88d6a2c705e9b67bb1ee794dba0617c12d3e7e5a398292f83459f29bc0d3
generated_at: 2026-12-14T14:16:31.883191+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/config.ts

## Purpose
Declares the deployment-level settings the sitemap module needs (currently only the maximum number of URLs per sitemap file) and exposes the list of static frontend pages. A module's own page address lives in that module's config, and static pages are deliberately not configuration: they exist or not with the frontend's router, not per deployment.

## Key elements
- `STATIC_PAGES: readonly string[]`: public frontend pages that take no id, as paths under `/<locale>/` (`''` is the home page). Taken from `FRONTEND_LINK_RULES.staticPages`, which comes from `shared/rules/frontend-links.generated.yaml`, the file the frontend's router is checked against.
- `sitemapConfig`: built with `defineConfig({ name: 'sitemap', shape: {...} })`. The settings are read per call, so tests can vary them.
  - `NODE_SITEMAP_URL_LIMIT`: an `int` defaulting to 50,000, with `min: 1` and `max: 50,000`.
- `SITEMAP_URL_LIMIT` (private constant, 50,000): the sitemaps.org ceiling on `<url>` entries per file. It serves as both the default and the upper bound of the setting.

## Relationships
- Uses `defineConfig` from `src/infrastructure/config/define.ts` and the `int` field helper from `src/infrastructure/config/fields.ts`.
- Reads `FRONTEND_LINK_RULES` from `src/infrastructure/http/frontend-link.ts` to populate `STATIC_PAGES`.
- The sibling sitemap files (`module.ts`, `pages.ts`, `service.ts`) and the integration tests (`src/modules/sitemap/tests/integration/sitemap.test.ts`, `tests/integration/sitemap-products.test.ts`) sit next to it in the dependency graph. This file doesn't show what each one imports from it.

## Notes
- `NODE_SITEMAP_URL_LIMIT` can only be lowered, never raised past the protocol's limit. The source says lowering it exists to make a file split visible (for example in tests).
