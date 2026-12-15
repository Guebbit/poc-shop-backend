---
source: src/modules/notes/module.yaml
source_sha256: 4a49baf1604f56f80606ce8795f2cd1f128a33f70496906970be4d627207c4d5
context_sha256: d7bf7b21b757fc7cf336dbe842d05235136e7fd28be28ace15210509363d3b3c
generated_at: 2026-12-14T13:00:27.449287+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/module.yaml

## Purpose
Declarative manifest for the `notes` module. Its summary describes it as the template to copy when starting a new domain, and as the anchor of the core tests: a small note with a draft, published, archived life. It should stay standalone and should not change shape lightly.

## Key elements
- `summary`: Human-readable statement of the module's role (reference template and core-test anchor), including the "SHOULD stay standalone / SHOULD NOT change shape lightly" constraints.
- `subdomain: generic`: Classifies the module under the generic subdomain.
- `tags: [tier:core]`: Marks it as a core-tier module.
- `dependsOn: []`: Declares no dependencies on other modules.
- `rateLimits.noteCreate`: The module's one rate limit:
  - `name`: "Note creation"
  - `namespace`: `note-create`
  - `environmentVariable`: `NODE_NOTE_RATE_LIMIT_MAX`, which sets the maximum.
  - `defaultMax`: 30
  - `windowMs`: `shared`
  - `bounds`: Notes created through `POST /notes`, spent by success.
  - `audited`: true

## Relationships
- `src/modules/notes/module.ts` is the sibling code file for this manifest. The YAML holds the metadata and rate-limit declaration.
- `dependsOn: []` means no module depends on `notes` in the manifest's declared graph. The summary also says the standalone property should hold "either way", so no other module should depend on it.

## Notes
- The empty `dependsOn` is deliberate. The summary says the module SHOULD stay standalone, so adding a dependency breaks its role as a template and test anchor.
- `windowMs: shared` is a keyword, not a number of milliseconds. The file doesn't say what it resolves to.
- The `bounds` text says the limit is "spent by success", so only successful creations appear to count against it. The YAML doesn't show how this is enforced.
