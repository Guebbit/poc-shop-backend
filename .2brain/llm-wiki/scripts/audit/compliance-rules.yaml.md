---
source: scripts/audit/compliance-rules.yaml
source_sha256: 7730c14e5c37a7daa334bfd52555a9d93ae885c3fb17bcfc5c90584deee64a3e
context_sha256: 688d7bad0aacdefbfe749eef9486fb99ab40c095d75fc4952fa58b23622c6124
generated_at: 2026-12-14T10:12:35.495245+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/compliance-rules.yaml

## Purpose
A shared registry of compliance rules (GDPR, ePrivacy, consumer protection, DMCA, PCI-DSS, EU AI Act and similar) that the backend and frontend audit prompts evaluate. It is stored once so both audits read the same copy. Each audit filters rules by `responsibility` and checks only its own side's evidence hints.

## Key elements
- `version: 1`: schema version of the registry.
- `rules:`: the active list. Both audit prompts evaluate these.
- `suggested_rules:`: a staging area for candidate rules awaiting human approval. Neither prompt may read it. To promote a rule, move its entry under `rules:` and delete `suggested_reason`.
- Per-rule fields:
  - `id`, `title`, `category`, `severity`, `rule`: identify the rule and state the requirement in prose.
  - `responsibility`: `both` or `backend`. It decides which audit evaluates the rule.
  - `applies_when`: prose that the auditing model judges against the app's actual shape at run time.
  - `evidence.backend` / `evidence.frontend`: hints naming files, routes, docs and env vars to check. They may be `[]`.
  - `references`: legal citations.
  - `notes`: extra guidance and the criteria for a VIOLATION verdict. It may be `null`.
- Rules visible in this excerpt:
  - `legal-pages-published` (high, both)
  - `signup-mandatory-consent-checkbox` (high, both)
  - `dmca-agent-published` (medium, both)
  - `sensitive-data-plaintext-storage` (critical, backend)
  - `ai-usage-policy-disclosure` (medium, both)
  - `biometric-consent-required` (critical, both)

## Relationships
- `scripts/audit/compliance-backend/SKILL.md` and `scripts/audit/compliance-frontend/SKILL.md` are the two consumers. Each reads this file, keeps the rules matching its `responsibility`, and evaluates only its own `evidence.<side>` hints.
- The frontend audit reads this same copy rather than keeping its own.

## Notes
- `applies_when` is prose, not a boolean flag. No rule is mandatory on its face. Some rules are currently NOT-APPLICABLE (the AI and biometric rules, and DMCA "N/A today"). They are kept so that they fire once the relevant feature is added.
- Evidence hints must point to the authored contract: `src/modules/<m>/openapi.yaml` fragments or `shared/contracts/openapi.root.yaml`. They must not point to the generated, gitignored root `openapi.yaml`, which a worktree may lack. Cite the fragment's line.
- The `signup-mandatory-consent-checkbox` rule treats the Terms as a contract step that is accepted. The privacy notice is information that is shown, not agreed to. Cookie and analytics consent must be asked separately and not bundled.
- The placeholder legal pages (`<LegalPlaceholder>`) are the designed default and never decide the verdict in `legal-pages-published`. The audit judges the pages, routes, footer links and identity.
