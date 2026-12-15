---
source: src/modules/returns/authorization-roles.yaml
source_sha256: a29d7edb35a816b8397a53c23015f99dad5defa1c300783c021c5ff7c7623216
context_sha256: cd7014c14cb7d2abc5d366c2f6a0252a1cc52901e55c0bf290ae633bf6e61541
generated_at: 2026-12-14T13:59:11.839006+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/authorization-roles.yaml

## Purpose
Declares which permissions each role holds for the returns module. Its entries are merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. The header points to `docs/understand/authorization-model.md` for background.

## Key elements
Everything sits under a single top-level `grants` map. It maps each role to a list of permission names:

- `manager`: `ReturnDisplay`, `ReturnManagement`, `ReturnReceiving`. A comment describes this as reading the queue, deciding a request, and recording goods arriving.
- `warehouse`: `ReturnDisplay`, `ReturnReceiving`. It can read the queue and confirm goods arrived. It has no `ReturnManagement`, because deciding whether a return was owed belongs to the manager and the support desk.
- `support`: `ReturnDisplay`, `ReturnManagement`. It can read the queue and answer a request.
- `moderator`: `ReturnDisplay`, `ReturnManagement`.
- `admin`: `ReturnDisplay`, `ReturnManagement`, `ReturnReceiving`.

The three permissions split as follows:
- `ReturnDisplay` is read access to the returns queue.
- `ReturnManagement` is deciding or answering a request.
- `ReturnReceiving` is recording that goods arrived.

## Relationships
- It sits next to `src/modules/returns/authorization.yaml` in the same module. The permission names used here are presumably defined there, but this file's content doesn't confirm that.

## Notes
- The header says `npm run regenerate` merges this file's entries into `shared/rules/authorization-roles.generated.yaml`, so edit this source file and regenerate rather than hand-editing the generated output.
- Only `warehouse` is deliberately limited. It lacks `ReturnManagement`, and a comment says so.
- `moderator` has no explanatory comment.
- `manager` and `admin` hold the same set of permissions.
