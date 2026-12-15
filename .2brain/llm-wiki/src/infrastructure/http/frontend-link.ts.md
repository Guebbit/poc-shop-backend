---
source: src/infrastructure/http/frontend-link.ts
source_sha256: 2311c8728220e3c5cb5605afc45b92acf5d7656e1da4638ced57db90a1127ce1
context_sha256: dc72458825cc94fab07b8d67e0303139a63e1671b6b257871c52b7d49de2b8d9
generated_at: 2026-12-14T10:57:15.137346+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/frontend-link.ts

## Purpose
Turns a path template plus parameters into a link into the paired frontend: the frontend's origin, a served locale segment, and the filled-in path. Infrastructure only builds URLs here. It doesn't know which links exist. Each module that sends links owns its own link kinds, `NODE_FRONTEND_LINK_*` env vars and default templates, and passes in a template that is already resolved.

## Key elements
- `FRONTEND_LINK_RULES`: the default link templates and the public pages that take no id. It is loaded from `frontend-links.generated.yaml` via `loadSharedRules` and validated with `frontendLinksSchema`. The paired frontend reads the same file.
- `linkTemplate`: re-exported from `config/shared-rules/frontend-links`. It is the Zod type for one path template, used in the `shape` argument of `ownLinkRows`.
- `ownLinkRows(section, shape)`: parses the `links` or `staffPages` section of `FRONTEND_LINK_RULES` against a module's own Zod shape. A missing row fails at boot and the error names the row.
- `fillPath(template, parameters)`: replaces every `{name}` placeholder with the URL-encoded value. It returns only the path, with no origin or locale. Modules also use it to store a screen to open, such as `notes/<id>`.
- `frontendLink(template, locale, parameters)`: returns `${NODE_FRONTEND_URL}/${locale}/${filledPath}`.
- `supportedLocale` (private): picks the locale segment. It tries `localeCandidatesFor(locale)`, keeps the first candidate that `isServedLocale` accepts, and otherwise uses `getFallbackLocale()`. For example, `it-CH` opens `/it/`.

## Relationships
- `src/infrastructure/config/shared-rules/load.ts` and `src/infrastructure/config/shared-rules/frontend-links.ts` supply `loadSharedRules`, `frontendLinksSchema` and `linkTemplate`.
- `src/infrastructure/http/config.ts` supplies `siteConfig()`, which provides `NODE_FRONTEND_URL`.
- `src/infrastructure/i18n/index.ts` supplies `getFallbackLocale`, `isServedLocale` and `localeCandidatesFor`. The `src/infrastructure/i18n/catalog.ts` and `src/infrastructure/i18n/served.ts` neighbors sit behind that import.
- The module configs (`src/modules/account/config.ts`, `src/modules/orders/config.ts`, `src/modules/products/config.ts`) and the modules that send links (`src/modules/notes/sitemap.ts`, `src/modules/notifications/emails.ts`, `src/modules/notifications/staff-routing.ts`, `src/modules/shop-tasks/emails.ts`, `src/modules/shop-tasks/services/tasks.ts`) are neighbors. They are the callers that supply templates and call `ownLinkRows`, `fillPath` or `frontendLink`.

## Notes
- The locale segment is never part of `template`. It is always prepended from `locale`, because every frontend route lives under `/:locale`.
- The locale is always a served tag. The frontend routes only served tags, and a redirect from a stray one would drop the `#token` fragment of reset, signup or email-change links.
- `fillPath` uses a function replacer, so a `$&` in a value is treated as text. A parameter name the template lacks is never substituted.
- `siteConfig()` is read lazily on each call, so tests can set `NODE_FRONTEND_URL` after import.
