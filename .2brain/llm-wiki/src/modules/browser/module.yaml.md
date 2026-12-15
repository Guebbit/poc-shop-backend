---
source: src/modules/browser/module.yaml
source_sha256: 1e42420461acd8e10c154a35c2b6cd21e40fc7750f2ced6920f0e331684b6caf
context_sha256: 659c1a815f7babbcda7fc2813503c27e0992d2ae3ece796d39ec8cf17b8a7ddc
generated_at: 2026-12-14T12:16:20.119256+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/browser/module.yaml

## Purpose
Module manifest for the browser module. It declares that the app owns a single headless Chromium instance, used to turn the app's own HTML into a PDF for the modules that print.

## Key elements
- `summary`: human-readable description of the module's role (the one headless Chromium, HTML to PDF for printing modules).
- `subdomain: generic`: classifies the module in the generic subdomain.
- `tags: [tier:shop]`: tagged `tier:shop`.
- `dependsOn: []`: declares no dependencies on other modules.

## Relationships
- `src/modules/browser/module.ts` is the module's code counterpart. This YAML supplies the metadata, and the implementation is expected there. The YAML itself doesn't show how the two are linked.

## Notes
- The empty `dependsOn` means the browser module is a leaf. Per the summary, other (printing) modules use it, not the reverse.
- The summary says this is the *only* Chromium the app owns. Printing modules should go through this module and not start their own browser.
