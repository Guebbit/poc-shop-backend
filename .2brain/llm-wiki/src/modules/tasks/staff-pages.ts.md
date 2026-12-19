---
source: src/modules/tasks/staff-pages.ts
source_sha256: 10c7cc42938a5f2a8c3db5badc910f4c626210faa92b10a311a982892d500d66
context_sha256: a7ffd4dd03d6fe9909d970ef097483c6def310eee7576f0de0577ee0f7cc2f10
generated_at: 2026-12-19T12:15:49.851365+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/staff-pages.ts

## Purpose
Declares the staff-facing page link(s) the tasks module redirects people to. It reads them from the module's own `frontend-links.yaml` and exposes them as a validated constant. The module fails at boot if the row is missing.

## Key elements
- `STAFF_PAGES`: the result of `ownLinkRows('staffPages', { task: linkTemplate })`. It is the module's `staffPages` row from `frontend-links.yaml`, and it expects one entry, `task`, shaped as a `linkTemplate`.

## Relationships
- Imports `linkTemplate` and `ownLinkRows` from `src/infrastructure/http/frontend-link.ts`. These do the row lookup and the template typing and validation.
- `src/infrastructure/config/shared-rules/frontend-links.ts` is a graph neighbor in the frontend-links config area. The file's content shows no direct interaction with it.
- `src/modules/tasks/emails.ts` is a sibling in the tasks module. The file's content shows no direct interaction with it.

## Notes
- The boot-time failure on a missing row comes from the "checked row" behavior of `ownLinkRows`. Add the `staffPages.task` entry to the module's `frontend-links.yaml` before relying on this constant.
