---
source: src/modules/audit-logs/presenter.ts
source_sha256: a9ddd4bc12c9e329e0736aac7c5f2211f47070c39023ff77b1f772b40223d657
context_sha256: cab7a97557b6b9063182d5fa33d7a8e64b4dbf23c8d54eff72120c3485db15d8
generated_at: 2026-12-14T12:13:52.898989+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/presenter.ts

## Purpose
Defines how the platform operator sees an audit entry. The tenant view returns a stored entry as the repository normalised it. The operator view differs in one way: the IP address is replaced by a digest. Repeated attempts from one address still correlate, and the operator never reads the IPs of a tenant's visitors.

## Key elements
- `presentIncidentEntry(item: AuditEntryItem): AuditEntryItem` is the only export. It returns a copy of the entry. If `item.ip` is defined, it replaces `ip` with `correlationDigest(item.ip)`. All other fields pass through unchanged.

## Relationships
- `src/infrastructure/security/pseudonymise.ts` provides `correlationDigest`, which produces the digest that replaces the IP.
- `src/types/index.ts` provides the `AuditEntryItem` type, used for both input and output (imported as `@types`).
- `src/modules/audit-logs/service.ts` is a neighbor in the dependency graph. This file doesn't import it, and the file's content doesn't show how the two interact.

## Notes
- The function is pure and does not mutate the input.
- If `ip` is `undefined`, the result has no `ip` override. The original entry's `ip` handling is left as it was, and no digest is computed.
