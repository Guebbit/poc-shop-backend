---
source: src/infrastructure/http/frontend-link.ts
source_sha256: 2311c8728220e3c5cb5605afc45b92acf5d7656e1da4638ced57db90a1127ce1
context_sha256: 011b4382ee3aff6d7902b329621b1addb6e39f168dc4721215c0e2071a7acc80
generated_at: 2026-12-19T11:00:15.321736+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/frontend-link.ts

## Purpose
Turns a path template plus parameters into an absolute link into the paired frontend: the frontend's origin, then the caller's locale, then the filled-in path. Infrastructure only builds URLs here. It doesn't know which links exist. Each module owns its own link kinds, `NODE_FRONTEND_LINK_*` env vars and default templates, and passes in a template that is already resolved.

## Key elements
- `FRONTEND_LINK_RULES`: the contents of `frontend-links.generated.yaml`, loaded with `loadSharedRules` and validated by `frontendLinksSchema`. It holds the default link templates and the public pages that take no id. The paired frontend reads the same file.
- `linkTemplate`: re-exported from `config/shared-rules/frontend-links`. It is the Zod type for one path template, used as the row type in `ownLinkRows`'s `shape`.
- `ownLinkRows(section, shape)`: parses `FRONTEND_LINK_RULES.links` or `.staffPages` against a module's own Zod shape. A named row that is missing fails at boot, and the error names the row. It returns the rows typed by `shape`.
- `fillPath(template, parameters)`: replaces each `{name}` placeholder with the URL-encoded value. Parameters the template doesn't use are ignored. The replacer is a function, so a `$&` in a value stays literal text. Modules also use it to store a "screen to open" path (e.g. `notes/64b7...`) before any origin or locale is known.
- `frontendLink(template, locale, parameters)`: returns `${NODE_FRONTEND_URL}/${locale}/${filledPath}`.
- `supportedLocale` (private): maps a locale to a served locale tag.

## Relationships
- **`config/shared-rules/load` and `config/shared-rules/frontend-links`**: supply the loader, the schema and `linkTemplate` for `FRONTEND_LINK_RULES`.
- **`http/config`**: `siteConfig().NODE_FRONTEND_URL` provides the origin.
- **`i18n` (`index`)**: `localeCandidatesFor`, `isServedLocale` and `getFallbackLocale` drive locale resolution. The neighbor list also includes `i18n/catalog` and `i18n/served`, but this file doesn't import them directly.
- **Consumers**: the listed module files (`account/config`, `orders/config`, `products/config`, `account-tasks/services/tasks`, `shop-tasks/emails`, `notifications/emails`, `notifications/staff-routing` and its test, `notes/sitemap`) are neighbors in the dependency graph. They are the kind of code that owns link kinds and builds mail or sitemap links with these helpers.

## Notes
- The locale segment is never part of `template`. It is always added first, from `locale`, because every frontend route lives under `/:locale`.
- Locale resolution tries the tag, then its base language, then the fallback, and takes the first served one (`it-CH` becomes `it`). The frontend only routes served tags, and a redirect from a stray tag would drop the `#token` fragment of reset, signup or email-change links. So an unknown or disabled tag ends at the fallback.
- `NODE_FRONTEND_URL` is read lazily on each call, so tests can set it after import.
- Templates may carry a fragment (e.g. `password-reset/confirm#token={token}`). `fillPath` encodes only the values, not the template.
- `FRONTEND_LINK_RULES` is loaded at module import. Because the file is shared with the frontend, a path its router lacks fails there, not in a reader's inbox.
