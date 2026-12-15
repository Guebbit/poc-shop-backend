---
source: src/modules/sitemap/module.ts
source_sha256: 7c9954938c4341fc209281a5ffcd629e2c7eb15c79df56f14a4f30325df92de9
context_sha256: 5a32a2b0c4a6974af78c0c306a2f1a342eff57c1a3275b52bab7349aaf7ac24c
generated_at: 2026-12-14T14:17:08.645816+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/module.ts

## Purpose
Manifest entry for the `sitemap` module, which serves `sitemap.xml` for search engines, built on request from what the modules list. It owns no collection and imports no other module. Pages from every other module reach it through the kernel registry.

## Key elements
- **default export** – the module's `AppModule` manifest (`satisfies AppModule`):
  - `name: 'sitemap'`
  - `mounts`: mounts the `router` from `./routes` at `/sitemap`
  - `config`: `[sitemapConfig.slice]`, the module's settings
  - `sitemapSources`: `{ pages: pagesSitemapSource }`, this module's own source
  - `onRegistered`: the hook below
  - `personalData: 'none'`: it owns no collection and publishes addresses that are already public
- **`onRegistered(modules)`** – called once every enabled module is known. It calls `resolveSitemapSources(modules)` to collect their `sitemapSources` declarations and passes the result to `sitemapService.setSources(...)`.

## Relationships
- **`src/kernel/registry.ts`**: provides the `AppModule` type and `resolveSitemapSources`. This is how other modules' pages reach the sitemap without being imported.
- **`src/modules/sitemap/config.ts`**: supplies `sitemapConfig`, whose `slice` is registered as the module's config.
- **`src/modules/sitemap/pages.ts`**: supplies `pagesSitemapSource`, the module's own source, declared in the manifest's `sitemapSources`.
- **`src/modules/sitemap/routes.ts`**: supplies the `router` mounted at `/sitemap`.
- **`src/modules/sitemap/service.ts`**: supplies `sitemapService`, which receives the resolved sources.
- **`src/modules/sitemap/openapi.yaml`**: not imported here. It sits alongside the module as a neighbor in the graph.

## Notes
- Sources are collected in `onRegistered`, not `subscribe()`, because `subscribe()` runs too early to see all enabled modules. The `webhooks` module collects its `publicEvents` the same way.
- `modules` is passed in registration order.
