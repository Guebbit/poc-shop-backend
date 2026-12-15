---
source: src/modules/zammad/config.ts
source_sha256: 7377ea2cd359dbd68fe2ac58407ef8351bcd1952ac314a19025c915bfd04e92f
context_sha256: 82c87ddcc7fdd8169f87a1a3d745f5b6f2b1c9015d492254d45ade63f9a76cee
generated_at: 2026-12-14T15:07:45.432273+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/config.ts

## Purpose
Defines the Zammad hand-over module's settings and exposes typed accessors for them. Everything hangs on `NODE_ZAMMAD_URL`: when it is unset the module is inert and only basic mode (the support mailbox and the contact to-do) applies.

## Key elements
- `zammadConfig` — a `defineConfig` slice named `zammad` with these fields:
  - `NODE_ZAMMAD_URL` (text, no default): the internal rails address on the `helpdesk` network, not nginx or the public host.
  - `NODE_ZAMMAD_API_TOKEN` (sensitive text): the integration user's HTTP token. `NODE_ZAMMAD_API_TOKEN_FILE` can stand in for it.
  - `NODE_ZAMMAD_GROUP` (text): the Zammad group a contact message is filed in.
  - `NODE_ZAMMAD_RETENTION_DAYS` (int, default 730, min 1): days a ticket is kept after its last customer contact, read by the retention job.
- `check` — runs only when the URL is set. It reports an error if the URL cannot be parsed (`URL.canParse`) or if the token or group is missing.
- `ZammadSettings` — interface with `url` (no trailing slash), `token` and `group`.
- `zammadSettings()` — returns `ZammadSettings`, or `undefined` while inert. It strips trailing slashes from the URL and falls back to `''` for the token and group, which `check` guarantees are present.
- `zammadEnabled()` — `true` when a URL is set.

## Relationships
- Builds on `src/infrastructure/config/define.ts` (`defineConfig`) and `src/infrastructure/config/fields.ts` (`int`, `text`).
- The neighbouring Zammad files (`src/modules/zammad/client.ts`, `src/modules/zammad/module.ts` and the `src/modules/zammad/services/` files for erase-job, export-section, handover, profile-sync, retention and setup) sit next to this one in the module. Based on the file's own comments, the retention job reads `NODE_ZAMMAD_RETENTION_DAYS`, and the adapter uses `ZammadSettings` to talk to Zammad.
- `src/modules/zammad/tests/unit/config.test.ts` covers this file, and `src/modules/zammad/tests/real-zammad/support.ts` is a related test support file.

## Notes
- The `check` and the accessor work together: a half-configured module (URL set, token or group missing) is refused at boot, so `zammadSettings()` never returns an empty token or group in practice.
- Unset URL is the off switch. There is no separate enable flag.
