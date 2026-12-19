---
source: scripts/audit/owasp-asvs/asvs.yaml
source_sha256: b8e04984b1e51ec3569cef91e93a13229ecb3d5ca8ff12e5fcae981b9772a492
context_sha256: a686e633de30b7445d9487a2b6d87ad02b2f2893ef409def356be5fb55891ffb
generated_at: 2026-12-19T10:37:14.802327+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/owasp-asvs/asvs.yaml

## Purpose
Backend half of the OWASP ASVS 5.0 rule registry. It lists the ASVS 5.0.0 level 1 and 2 requirements (verbatim text, CC BY-SA 4.0) that the audit skill in `SKILL.md` checks the codebase against. Each row also carries a project-specific "evidence" hint that points to the docs pages describing the relevant defence. The file was generated once on 2026-11-25 from the official ASVS CSV and has been edited by hand since. There is no generator to re-run.

## Key elements
- `version: 1`: schema version of the registry.
- `rules:`: list of requirement rows. Each row has these fields:
  - `id`: unique, in the form `asvs-<chapter>-<section>-<item>`, e.g. `asvs-1-2-4`.
  - `req`: the ASVS requirement number, e.g. `1.2.4`.
  - `level`: 1 or 2, the lowest ASVS level that requires the row.
  - `section`: the ASVS section name, e.g. "Injection Prevention", "Sanitization", "Encoding and Sanitization Architecture".
  - `applies_when`: `null`, or a sentence saying when the row applies. A row that does not apply is reported NOT-APPLICABLE with the reason and is never skipped.
  - `rule`: the requirement text, verbatim. The audit re-reads it against the standard.
  - `evidence`: a list of docs anchors, such as `docs/understand/defences/injection.md#...` and `docs/understand/defences/client-side.md#...`. These are only a starting point. The code decides the verdict, and test paths are deliberately excluded because a test is a claim.
- Scope, as stated in the header:
  - Included: all level 1 and 2 requirements.
  - Excluded: chapter V17 (WebRTC, which the app doesn't use), the OAuth/OIDC provider parts of V10 (V10.4, V10.6, V10.7, since the app is a client and resource server), and level 3.
- The visible rows cover chapter V1 (encoding, injection prevention, sanitization), for example `asvs-1-1-1` through `asvs-1-3-7`.

## Relationships
- `scripts/audit/owasp-asvs/SKILL.md` reads this file. The header says it is read by that skill, which uses the rows as its audit checklist.

## Notes
- The file is a separate work under CC BY-SA 4.0 inside a repository under another licence. The licence covers this file alone.
- Only the `evidence` hints are original to the project. The requirement text must stay verbatim.
- Many rows in the same section share an identical `evidence` list, so the hints are section-level pointers and not requirement-specific.
- Evidence lists use a multi-line flow-sequence style, indented four spaces.
