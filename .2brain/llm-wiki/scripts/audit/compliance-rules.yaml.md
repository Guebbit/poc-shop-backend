---
source: scripts/audit/compliance-rules.yaml
source_sha256: 7730c14e5c37a7daa334bfd52555a9d93ae885c3fb17bcfc5c90584deee64a3e
context_sha256: 688d7bad0aacdefbfe749eef9486fb99ab40c095d75fc4952fa58b23622c6124
generated_at: 2026-12-19T10:37:07.956079+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/compliance-rules.yaml

## Purpose
A single shared registry of compliance rules (GDPR, ePrivacy, DMCA, PCI-DSS, EU AI Act, and so on) used by the AI-driven compliance audits. The backend and frontend audit prompts both read it. Each prompt filters by `responsibility` and evaluates only its own `evidence.<side>` hints. The file is kept in one place so the two audits don't drift apart.

## Key elements
- **`version: 1`**: schema version.
- **`rules:`**: the active rules. Both audit prompts evaluate these.
- **`suggested_rules:`**: a staging area for candidate rules awaiting human approval. The header says neither prompt may read it. To promote a rule, move the entry under `rules:` and delete its `suggested_reason`.
- **Per-rule fields**:
  - `id`, `title`, `category`, `responsibility` (`both` or `backend`), `severity`
  - `rule`: the requirement itself.
  - `applies_when`: prose the auditing model judges against the app's actual shape at run time. It is not a boolean flag.
  - `evidence.backend` / `evidence.frontend`: hints on where to look, such as files, routes, docs and env vars. A list may be empty.
  - `references`: legal citations.
  - `notes`: guidance on verdicts, such as what counts as a VIOLATION or SATISFIED. It can be `null`.
- **Rules visible in this excerpt**:
  - `legal-pages-published` (high): privacy, cookie and terms pages and the legal notice exist and are reachable.
  - `signup-mandatory-consent-checkbox` (high): every account records its holder's own acceptance of the Terms. The checkbox is not pre-ticked. The privacy notice is shown, not agreed to. Cookie and analytics consent is asked separately.
  - `dmca-agent-published` (medium): a copyright agent contact and takedown process. Currently N/A, because no customer-authored content is shown to others.
  - `sensitive-data-plaintext-storage` (critical, backend only): passwords, tokens, PANs and biometric data are never stored in plaintext.
  - `ai-usage-policy-disclosure` (medium): an AI usage policy is needed once AI runtime features exist. Currently NOT-APPLICABLE.
  - `biometric-consent-required` (critical): explicit, revocable consent for biometric auth. Currently NOT-APPLICABLE.

## Relationships
- Read by `scripts/audit/compliance-backend/SKILL.md` and `scripts/audit/compliance-frontend/SKILL.md`. Each evaluates the rules relevant to its side.
- Evidence hints point into the application source and docs, such as `src/modules/**`, `docs/understand/*.md` and `.env-example`. These are paths for the audits to inspect, not dependencies of this file.

## Notes
- Evidence hints must cite the authored contract: a module's `src/modules/<m>/openapi.yaml` fragment or `shared/contracts/openapi.root.yaml`. They must not cite the generated, gitignored root `openapi.yaml`, which a worktree may lack. Cite the fragment's line.
- No rule is mandatory on its face. `applies_when` is evaluated at audit time. Several rules are written as a standing NOT-APPLICABLE and are meant to start firing once a matching feature (AI, biometrics, user-generated content) is added.
- The `notes` fields carry verdict criteria. For example, the placeholder legal text never decides the verdict for `legal-pages-published`, and wording that asks the user to "agree to" the privacy notice is flagged.
