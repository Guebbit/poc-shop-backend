---
source: src/kernel/middlewares/locale-preview.ts
source_sha256: 63bbecc6b3d129c3ea47f0a2af46a0ffda93dfebf832498df8b6650661814ec5
context_sha256: d52135a9c7e8d8db49c69c2f58e4360d0e821f19b95b9d6a25fc1c3bc147a166
generated_at: 2026-12-14T11:20:35.033343+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/middlewares/locale-preview.ts

## Purpose
Express middleware that lets staff preview a draft (switched-off) language's translated text. If the caller's first `Accept-Language` choice is a draft language and they are allowed to read drafts, the request is re-bound to that language. Everyone else keeps the live locale already chosen earlier, and no error is raised.

## Key elements
- `previewDraftLanguage(request, response, next)` is the only export. It does the following:
  - It reads the first entry of `request.acceptsLanguages()` (best first) and passes it to `draftLocaleFor`. A draft at a lower `q` behind a live language doesn't trigger a preview.
  - It calls `next()` unchanged when there is no draft locale, when `request.locale` already equals the draft, or when `canPreviewDraftLanguages(request.caller)` is false.
  - Otherwise it builds a context with `createPreviewContext(draft)` and sets `request.locale` and `request.t` from it. It sets the `Content-Language` header to the draft and calls `markDraftPreview(response)`. Finally it calls `next` inside `runWithLocaleContext(context, next)`.

## Relationships
- `src/infrastructure/http/middlewares/cache.ts`: provides `markDraftPreview`, which makes the response `private, no-store`. This keeps preview text out of shared caches.
- `src/infrastructure/i18n/index.ts`: provides `createPreviewContext`, `draftLocaleFor` and `runWithLocaleContext`. `context.ts` and `served.ts` are in the same i18n area, but this file doesn't import them directly.
- `src/kernel/translation.ts`: provides `canPreviewDraftLanguages`, the permission check (`display:Locale`, asked through the translation port).
- `src/modules/notes/routes.ts` and `src/modules/products/routes.ts`: routers that mount this middleware.
- `tests/unit/kernel/locale-preview.test.ts`: unit tests for it.

## Notes
- Order matters. Mount it per router **after** `getAuth`, because it needs `request.caller`. Mount it **before** `setCache`, because the cache key is built from `request.locale`.
- It assumes `locale.ts` has already set `request.locale` and `request.t`. It only overrides them for authorized previews.
- Reads in a preview resolve the draft language's text over the normal live chain, field by field.
