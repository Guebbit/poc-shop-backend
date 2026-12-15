---
source: shared/rules/rate-limits.yaml
source_sha256: 5c4bbe51fc2d1de42a34ff8230ae2ba71b20c4c2862aa604988fa3b81d38db83
context_sha256: 270fa87b0a20afb4e1689824dc3a36082794db543f1c91cc06d3bb43497e0566
generated_at: 2026-12-14T10:40:36.556966+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/rate-limits.yaml

## Purpose
Declares the kernel's rate-limit budgets as data: the browsing ("global") brake, the api-key brake and the image-upload brake. It is the single declarative source for their names, namespaces, env vars, default maximums, window and audit mode. A module's own budgets live in its `module.yaml` under `rateLimits:`, using the same fields.

## Key elements
All entries sit under the top-level `rateLimits:` key, keyed by `namespace` in camelCase.

- `global` — "Browsing (global)", namespace `global`, env `NODE_RATE_LIMIT_MAX`, default max 100, window `shared`, `audited: false`. Covers every request. A request carrying a valid api-key is refunded once it ends and counted against that key instead. A fake key does not earn the refund.
- `apiKey` — "Api-key requests", namespace `api-key`, env `NODE_API_KEY_RATE_LIMIT_MAX`, default max 120, window `shared`, `audited: first`. Keyed on the credential, not the address.
- `uploads` — "Image uploads", namespace `uploads`, env `NODE_UPLOAD_RATE_LIMIT_MAX`, default max 20, window `shared`, `audited: true`. Applies to routes that accept an image upload. The reason given is that image processing (`worker.image.digest`) is CPU-bound.

Field meanings:
- `windowMs` is in milliseconds, or `shared` to use `NODE_RATE_LIMIT_WINDOW_MS`.
- `audited` is `true` (every refusal stored), `false`, or `first` (the first refusal per key per window is stored, the rest are log lines).
- `bounds` is a prose description of what the budget covers.

## Relationships
- `src/modules/account/module.ts` is a graph neighbor. The file content does not show how the two interact, so no dependency is documented here.

## Notes
- This file is not read at boot. Per its header comment, `npm run regenerate` turns it into generated code, so edits have no effect until that is run.
- Key generators, what counts as a success and what is skipped stay in code, not in this file.
- The `apiKey` budget is deliberately `audited: first`. A key over its limit refuses every request until the window ends, so storing each refusal would mean one write per request.
