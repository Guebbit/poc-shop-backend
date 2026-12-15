---
source: scripts/audit/owasp-asvs/asvs.yaml
source_sha256: b8e04984b1e51ec3569cef91e93a13229ecb3d5ca8ff12e5fcae981b9772a492
context_sha256: a686e633de30b7445d9487a2b6d87ad02b2f2893ef409def356be5fb55891ffb
generated_at: 2026-12-14T10:12:42.238785+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/owasp-asvs/asvs.yaml

## Purpose
A hand-maintained registry of OWASP ASVS 5.0.0 requirements (level 1 and 2) for the backend half of the app. It is the rule list that the ASVS audit skill reads. Each row pairs the verbatim requirement text with pointers to the docs pages that describe the matching defence. The pointers are starting points only; the audit decides from the code.

## Key elements
- `version: 1`: schema version of the registry.
- `rules:`: list of requirement rows. Each row has these fields:
  - `id`: unique, of the form `asvs-<chapter>-<section>-<item>`.
  - `req`: the ASVS requirement number, e.g. `1.2.4`.
  - `level`: `1` or `2`, the lowest ASVS level that requires the row.
  - `section`: the ASVS section name, e.g. "Injection Prevention" or "Sanitization".
  - `applies_when`: `null`, or a sentence saying when the row applies. A row that does not apply is reported NOT-APPLICABLE with the reason, never skipped.
  - `rule`: the requirement text, verbatim. The audit re-reads it against the standard.
  - `evidence`: docs page anchors, mostly under `docs/understand/defences/` (`injection.md`, `client-side.md`). They contain no test paths, because a test is a claim and not proof.
- The visible rows cover chapter V1 (Encoding and Sanitization Architecture, Injection Prevention, Sanitization).

## Relationships
- `scripts/audit/owasp-asvs/SKILL.md` reads this file. The header comment says so explicitly.
- The `evidence` anchors point into the `docs/understand/defences/` pages.

## Notes
- **Scope:** all level 1 and 2 requirements, except chapter V17 (WebRTC) and the OAuth/OIDC provider parts of V10 (V10.4, V10.6, V10.7). The app is an OAuth client and resource server, never a provider. Level 3 is out.
- **Provenance:** generated once on 2026-11-25 from the official ASVS v5.0.0 CSV, then edited by hand. There is no generator to re-run. Only the `evidence` hints are original to this repo.
- **Licence:** the requirement text is © OWASP Foundation under CC BY-SA 4.0. The header says this file is a separate work under that licence, and the licence covers this file alone, not the rest of the repository.
- Many rows in a section share an identical `evidence` list, so the hints are section-level and not specific to a requirement.
- Edit by hand and keep `rule` text verbatim from the standard.
