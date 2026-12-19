---
source: src/modules/notes/module.yaml
source_sha256: 4a49baf1604f56f80606ce8795f2cd1f128a33f70496906970be4d627207c4d5
context_sha256: 3d53b021328e8f5bee2a9a0c50357204cc44744e6e4177cf3f244f502abd955a
generated_at: 2026-12-19T11:36:12.882575+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/module.yaml

## Purpose
Module manifest for the `notes` domain. It describes a small note entity with a draft, published, and archived life. It is meant as the template to copy when starting a new domain, and it anchors the core tests. The `summary` says it should stay standalone, with no dependency in either direction, and should not change shape lightly.

## Key elements
- `summary`: human-readable statement of the module's role, as described above.
- `subdomain: generic`: the module's subdomain classification.
- `tags: [tier:core]`: marks it as a core-tier module.
- `dependsOn: []`: declares no dependencies on other modules.
- `rateLimits.noteCreate`: the module's one rate limit.
  - Name: "Note creation".
  - Namespace: `note-create`.
  - Max: configurable through the `NODE_NOTE_RATE_LIMIT_MAX` environment variable, with a default of `30`.
  - `windowMs: shared`: uses the shared window value rather than its own number.
  - Scope: notes created through `POST /notes`, "spent by success".
  - `audited: true`.

## Relationships
- `src/modules/notes/module.ts`: the code-side counterpart in the same module directory. The rate-limit entry and the `POST /notes` reference suggest it is where the module's behavior lives. I can't confirm the exact wiring from this file alone.
- `src/modules/notes/openapi.yaml`: the API spec in the same directory. The `bounds` text names `POST /notes`, which is the endpoint the rate limit covers.

## Notes
- `dependsOn: []` is intentional. The summary asks that the module stay standalone with no dependency either way, so adding one would go against its stated purpose.
- The rate limit is counted only on success, per the `bounds` text, so failed creations don't spend it.
