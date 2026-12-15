---
source: src/modules/tasks/staff-pages.ts
source_sha256: 3a186e41c48553a4240b62786006a97109a9306770c87e84db3f06f4a30c4064
context_sha256: fbdde9f09dc3f5d70f50310b7c7f0869dd41cf6da77d13a8cdc7ae9a7e92a027
generated_at: 2026-12-14T14:27:14.138827+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/staff-pages.ts

## Purpose
Declares the two staff-facing screens the tasks module links people to: a single task page and a single account (user) page, such as the sender of a contact message. The link rows are read from this module's `frontend-links.yaml`.

## Key elements
- `STAFF_PAGES`: the exported result of `ownLinkRows('staffPages', { task: linkTemplate, user: linkTemplate })`. It holds the `task` and `user` link templates, each validated as a `linkTemplate`.

## Relationships
- Imports `linkTemplate` and `ownLinkRows` from `src/infrastructure/http/frontend-link.ts`, which supply the row-loading and template-validation mechanism.
- `src/infrastructure/config/shared-rules/frontend-links.ts` is a graph neighbor. This file does not import it directly, so any connection is through the frontend-link infrastructure.
- `src/modules/tasks/emails.ts` and `src/modules/tasks/services/system.ts` are graph neighbors. This file does not show how they use `STAFF_PAGES`.

## Notes
- The rows are checked at load time. The module fails at boot if either the `task` or `user` row is missing from the `staffPages` section of the YAML.
