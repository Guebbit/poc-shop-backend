---
source: src/modules/sitemap/module.ts
source_sha256: 7c9954938c4341fc209281a5ffcd629e2c7eb15c79df56f14a4f30325df92de9
context_sha256: 7da557264c78240341c3c65c041d4b737bb73a8d6eb5074316eb24ad0e84c4f9
generated_at: 2026-12-19T12:12:42.576089+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/module.ts

## Purpose
Declares the `sitemap` module's manifest entry. The module serves `sitemap.xml` for search engines, built on request from the sources that modules declare. It owns no collection and imports no other module. Every other module's pages arrive through the registry.

## Key elements
- **Default export**: an object that `satisfies AppModule`. It contains:
  - `name: 'sitemap'`
  - `mounts`: the `router` from `./routes`, mounted at `/sitemap`
  - `config`: `[sitemapConfig.slice]`, the module's settings
  - `sitemapSources`: `{ pages: pagesSitemapSource }`, the module's own source
  - `onRegistered`: the hook described below
  - `personalData: 'none'`, because the module only publishes addresses that are already public
- **`onRegistered(modules)`**: receives every enabled module in registration order. It calls `resolveSitemapSources(modules)` and passes the result to `sitemapService.setSources(...)`.

## Relationships
- **`src/kernel/registry.ts`**: provides the `AppModule` type and `resolveSitemapSources`, which gathers the `sitemapSources` declarations from all modules.
- **`./config`**: supplies `sitemapConfig`. Its `slice` is registered as the module's config.
- **`./pages`**: supplies `pagesSitemapSource`, the source this module contributes under the key `pages`.
- **`./routes`**: supplies the `router` mounted at `/sitemap`.
- **`./service`**: supplies `sitemapService`. `onRegistered` hands it the resolved sources.

## Notes
- Source collection happens in `onRegistered`, not `subscribe()`, because `subscribe()` runs before all enabled modules are known. The code comment says `webhooks` does the same for its `publicEvents`.
- The file's `@see` tag points to `docs/modules/sitemap.md#its-neighbourhood`.
