---
source: shared/contracts/spectral.modules.yaml
source_sha256: 2de149240cb69542e9eb31ce204a2a7d3cb1170518f097bcc35dd8b686606545
context_sha256: c7d4e3bb62d71ca70d928d5dfa48f6c7d3cf0fed6d13a53a72e5e1a99e22db29
generated_at: 2026-12-19T10:49:30.801935+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/spectral.modules.yaml

## Purpose
A Spectral ruleset for linting a single module's OpenAPI document (`src/modules/<name>/openapi.yaml`) on its own, run via `npm run lint:openapi:modules`. Each module is a complete OpenAPI document but not a complete API, so this file extends the main ruleset and turns off only the rules that expect a module to describe the whole deployment.

## Key elements
- `extends: ./spectral.yaml`: inherits the repo's full ruleset, including its operationId and success-body rules, unchanged.
- `operation-tag-defined: off`: a module's tags don't have to appear in a tag list. The root completes that list from each module's own `tags:` and `x-family`.
- `oas3-api-servers: off`: servers belong to the deployment, not to a module.
- `info-contact: off` and `info-description: off`: a module's `info` block only exists to make the file a valid document.

## Relationships
- `shared/contracts/openapi.root.yaml` declares the tag list, security schemes, servers and `info` prose once for the whole API. This file turns off the rules that would make each module restate those things.
- `shared/contracts/spectral.asyncapi.names.yaml` is a sibling ruleset in the same directory. This file contains no reference to it.

## Notes
- Disabling these rules here is safe only because the bundle lint (`npm run lint:openapi`) still enforces them through the base `spectral.yaml`. A missing tag is a real defect there.
- `oas3-operation-security-defined` is not changed here. It is already off in `spectral.yaml` for both the module and bundle runs. Undeclared security scheme names are checked by `tests/cross-cutting/identity-guards-follow-the-spec.test.ts`.
- To add a new module-level exception, add it under `rules:` with a comment explaining why a standalone module can't satisfy it.
