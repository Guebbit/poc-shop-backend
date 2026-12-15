---
source: src/modules/users/services/audit-changes.ts
source_sha256: 4fc6ba95d7eecfa7771a075fa432a9ae45f33a8437d3d6a1596ed6bc42a3f065
context_sha256: 869430fbe392521b61a6735a455a13d7f0ba3276e54677dc96afcfd9c3eb9aba
generated_at: 2026-12-14T14:38:42.020261+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/audit-changes.ts

## Purpose
Builds the field-level diff that an account edit leaves in its audit row. It is shared by the admin edit and the owner's own profile edit. It also encodes a privacy decision about which fields are recorded by value and which only by name. The audit collection is append-only and is never scrubbed on erasure.

## Key elements
- `userAuditChanges(user, data)`: returns an `AuditChanges` object, which is the `metadata` for the audit row. It is `{}` when no audited field moved.
  - `user` is the loaded `UserDocument`, not yet changed.
  - `data` is a `Readonly<Partial<Record<UserAuditedKey, unknown>>>` change-set. An absent key leaves the field alone, and `null` clears it.
- `UserAuditedKey` (internal type): the fields either edit can move: `username`, `email`, `phone`, `website`, `imageUrl`, `locale`, `analyticsConsent`.
- `USER_AUDITED_FIELDS` (internal constant): the privacy split.
  - `valued` fields have their values recorded: `locale`, `analyticsConsent`.
  - `named` fields have only their names recorded: `username`, `email`, `phone`, `website`, `imageUrl`.

## Relationships
- `src/infrastructure/observability/audit-changes.ts`: provides `auditChanges`, `AuditChanges` and `AuditedFields`. This file supplies the current values and the field config, and the infrastructure helper does the diffing.
- `src/modules/users/model.ts`: provides the `UserDocument` type that is read for current values.
- `src/modules/users/services/update.ts` and `src/modules/users/friends/account.ts`: neighbors in the graph. The file shows no direct interaction with either. The module doc says it serves the admin and owner edit paths.

## Notes
- Call it BEFORE the change is assigned. The document is updated in place, so calling it afterwards would lose the original values.
- `phone` is stored encrypted with a random IV, so equal numbers never compare equal. Decrypting just to diff would also let an audit row fail an edit. The current value is therefore replaced by the placeholder `'<set>'` (or `undefined` if unset). Sending a number counts as a change, and clearing an unset one does not.
- To keep personal data out of the append-only audit log, put new identifying fields in `named`. Use `valued` only for non-identifying preferences.
