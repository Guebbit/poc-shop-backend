---
source: scripts/audit/compliance-rules.yaml
<<<<<<< HEAD
source_sha256: 7730c14e5c37a7daa334bfd52555a9d93ae885c3fb17bcfc5c90584deee64a3e
context_sha256: 688d7bad0aacdefbfe749eef9486fb99ab40c095d75fc4952fa58b23622c6124
generated_at: 2026-12-14T10:12:35.495245+00:00
=======
source_sha256: 0d35548a9a876e0e3e3437bbcb45f6dd11c281e56c4bff3d605f1cc652239f2f
context_sha256: f96fc335ec524f37f9fed777f107c519487d8ba0089fde02b8be24216fccf10e
generated_at: 2026-12-19T06:01:32.300506+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/compliance-rules.yaml

## Purpose
<<<<<<< HEAD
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
=======
A shared registry of compliance rules used by the backend and frontend compliance audits. Each audit prompt filters rules by `responsibility` and evaluates only its own `evidence.<side>` hints. The file lives in one place, and the frontend audit reads this copy.

## Key elements
- `version: 1`: schema version.
- `rules:`: the active rules that either audit prompt evaluates.
- `suggested_rules:`: a staging area for candidate rules pending human approval. Neither prompt may read it. To promote a rule, move its entry under `rules:` and delete `suggested_reason`. This section is described in the header, but it isn't visible in the excerpt.
- Per-rule fields seen in the excerpt:
  - `id`, `title`, `category`, `severity`.
  - `responsibility`: `both` or `backend`.
  - `rule`: the requirement text.
  - `applies_when`: prose the auditing model judges against the app's actual shape at run time. It is not a boolean flag.
  - `evidence.backend` and `evidence.frontend`: file, route, or grep hints. `frontend` may be `[]`.
  - `references`: legal or standards citations.
  - `notes`: verdict guidance, or `null`.
- Rules visible in the excerpt:
  - `legal-pages-published` (consumer-protection, high, both): privacy policy, cookie policy, terms/marketing disclosures and legal notice must exist as reachable pages.
  - `signup-mandatory-consent-checkbox` (consumer-protection, high, both): each account records its holder's own Terms acceptance, with the time and version, through an unticked checkbox or a notice beside a provider button. The privacy notice is shown, not agreed to. Cookie and analytics consent is asked separately.
  - `dmca-agent-published` (ip, medium, both): a copyright agent contact and takedown process. It is currently N/A because no customer-authored content is shown to others.
  - `sensitive-data-plaintext-storage` (data-security, critical, backend): no plaintext passwords, tokens, card data, or biometrics. The notes say the baseline uses argon2id and sha256 digests.
  - `ai-usage-policy-disclosure` (ai-governance, medium, both): an AI usage policy and disclosure. It is currently NOT-APPLICABLE because no runtime AI feature exists in `src/`.
  - `biometric-consent-required` (data-security, critical, both): explicit, revocable consent for biometrics. It is currently NOT-APPLICABLE because no biometric code exists in this backend.

## Relationships
- The graph neighbors `scripts/audit/RULES.md` and `scripts/audit/tier-parity/tier-parity.ts` are listed as related. The visible content doesn't show how this file interacts with them.

## Notes
- Evidence hints should cite the authored contract: a module's `openapi.yaml` fragment under `src/modules/<m>/`, or `shared/contracts/openapi.root.yaml`. They must not cite the generated, gitignored root bundle, which a worktree may lack. Cite the fragment's line.
- No rule is mandatory on its face. `applies_when` is evaluated at run time.
- Several rules are marked N/A or NOT-APPLICABLE today. They are kept so they fire automatically once the relevant feature (UGC, AI, biometrics) is added.
- `legal-pages-published` treats the shipped `<LegalPlaceholder>` text, which has a visible warning, as the designed default. The verdict depends on the pages, routes, footer links, and identity, not on the placeholder text.
- `signup-mandatory-consent-checkbox` flags copy that asks users to "accept" or "agree to" the privacy notice. It also flags a single "I agree to everything" checkbox that bundles in cookie consent.
>>>>>>> core
