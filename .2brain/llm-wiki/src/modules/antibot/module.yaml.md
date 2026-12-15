---
source: src/modules/antibot/module.yaml
source_sha256: 96cd488a95503aca8eb16bafd09202e952a1ff27eef5842b1b0876d2748d591a
context_sha256: c38211a46124055ecdf9276947471e969cc3db93a6960600043a95aaf7fbf40f
generated_at: 2026-12-14T12:05:51.903255+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/antibot/module.yaml

## Purpose
Module manifest for the `antibot` module. It describes the module as the human-challenge port, and as the endpoint that tells a frontend which provider is active.

## Key elements
- `summary`: "The human-challenge port, and the endpoint that tells a frontend which provider is active."
- `subdomain: generic`: classifies the module as a generic subdomain.
- `tags: [tier:core]`: marks the module as core tier.
- `dependsOn: []`: the module declares no dependencies on other modules.

## Relationships
- `src/modules/antibot/module.ts` is the only graph neighbor. It sits next to this manifest in the same module directory. The manifest holds the metadata and `module.ts` is the module's code. The manifest does not name `module.ts` or any other file.

## Notes
- Because `dependsOn` is empty, the module declares no inter-module dependencies, even though it acts as a port for challenge providers.
- The summary says "port" and "provider". The manifest does not say which providers exist or how they are selected. Check `module.ts` for that.
