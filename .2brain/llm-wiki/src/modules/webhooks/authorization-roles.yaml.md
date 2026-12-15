---
source: src/modules/webhooks/authorization-roles.yaml
source_sha256: f4e28804a0e811975b51bd7beabe18fe64a1de3db5d7b13784d0c299c38c0c9a
context_sha256: dd2879c0b6b3c98271e07687e8a9ff9ba7fdc910c6f5a96b983d7b6b4bcc90cf
generated_at: 2026-12-14T14:50:18.578552+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/authorization-roles.yaml

## Purpose
Declares which permissions each role holds from the webhooks module. Its entries are merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. The header points to `docs/understand/authorization-model.md` for the broader model.

## Key elements
- `grants`: top-level map from role name to a list of permissions granted by this module.
- `grants.manager`: `WebhookDisplay`, `WebhookManagement`.
- `grants.admin`: `WebhookDisplay`, `WebhookManagement`.

## Relationships
- `src/modules/webhooks/authorization.yaml` is the module's sibling authorization file. The permission names listed here (`WebhookDisplay`, `WebhookManagement`) are presumably defined there. This file doesn't show that definition.

## Notes
- The header says the merged output is generated, so edit this file rather than the generated one. Run `npm run regenerate` afterward.
- `manager` and `admin` currently receive identical grants.
- The header's wording ("each role and audience") suggests audiences can also be listed. Only roles appear in this file.
