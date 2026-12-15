---
source: shared/contracts/spectral.modules.yaml
source_sha256: 2de149240cb69542e9eb31ce204a2a7d3cb1170518f097bcc35dd8b686606545
context_sha256: 07edcb200ce187179749cb4085b6a136ea37d212ad26794889abe90d7a618cbd
generated_at: 2026-12-14T10:38:07.104319+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/spectral.modules.yaml

## Purpose
A Spectral ruleset for linting a single module's OpenAPI fragment (`src/modules/<name>/openapi.yaml`) on its own, run via `npm run lint:openapi:modules`. Each module is a valid OpenAPI document but not a complete API, so this file switches off the rules that expect a document to describe the whole deployment.

## Key elements
- `extends: ./spectral.yaml`: inherits the repo's full ruleset, including its operationId and success-body rules, unchanged.
- `operation-tag-defined: off`: a module need not carry the root's tag list. An operation tagged `Notes` is correct without it.
- `oas3-api-servers: off`: servers belong to the deployment.
- `info-contact: off` and `info-description: off`: a module's `info` block exists only to make the file a valid document.

## Relationships
- **`shared/contracts/spectral.yaml`**: the base ruleset. This file extends it and only overrides the rules listed above. `npm run lint:openapi` runs `spectral.yaml` against the bundled contract, where those rules stay on.
- **`shared/contracts/openapi.root.yaml`**: declares once the tag list, security schemes, servers and `info` prose that modules omit. Its tag list is completed from the `tags:` (with `x-family`) that each module declares.

## Notes
- Disabling a rule here does not remove the check. A missing tag is still a real defect in the bundle.
- `oas3-operation-security-defined` is not toggled in this file. It is already off in `spectral.yaml` for both module and bundle linting. Undeclared security scheme names are instead checked by `tests/cross-cutting/identity-guards-follow-the-spec.test.ts`.
