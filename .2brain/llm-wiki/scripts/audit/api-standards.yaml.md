---
source: scripts/audit/api-standards.yaml
source_sha256: d5c56b4c5d7c466fd13cd666491fb72ead270627d6752a74bddada0a50f73166
context_sha256: 5139715cb60cfa3188d2a717753309aa34b6a3ee1f5e1518db524f13cda8bb55
generated_at: 2026-12-19T10:36:50.402832+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/api-standards.yaml

## Purpose
Rule registry for the API-standards audits. It lists, per standard, the clauses an API is judged against (RFC 9110, 9111, 9457 and others). Two audits read it. `api-http` judges the eight HTTP web standards. `api-style` judges one style guide, which is Zalando unless the API clearly leans Google AIP. It has the same top shape as `compliance-rules.yaml` (`version`, `rules`), but the per-rule fields differ.

## Key elements
- `version: 1` and `rules:`, the top-level keys.
- Per-rule fields, documented in the header comment:
  - `id`: `<standard>-<what>`, unique.
  - `standard`: one of `rfc9110`, `rfc9111`, `rfc9457`, `rfc5789`, `rfc7396`, `rfc6585`, `ratelimit-headers`, `idempotency-key`, `google-aip`, `zalando`.
  - `section`: the name of the part of the standard the rule comes from.
  - `rule`: what the standard says, with its BCP 14 keyword in capitals. A MAY clause cannot fail. A clause with no keyword is judged as a MUST.
  - `house`: null, or one sentence the API promises beyond `rule`, ending with a `docs/…#anchor` that promises it. It never takes a `difference` and is not counted in the budget.
  - `source`: a URL or list of URLs. The clause holding the MUST comes first. The audit re-reads each one.
  - `evidence`: where to look, such as contract JSONPaths in `openapi.yaml`, code paths and docs pages.
  - `lint`: `possible` means a mechanical finding is reported only and never turned into a Spectral rule. `no` means judgement only.
  - `difference`: null, or one or more ids of rows in "Where we differ" in `docs/understand/api-standards.md`. A known difference is reported as KNOWN-DIFFERENCE, not as a violation.
- Rules in the visible part, grouped by standard:
  - RFC 9110: `rfc9110-get-safe`, `rfc9110-delete-no-body`, `rfc9110-created-means-created`, `rfc9110-conditional-requests`.
  - RFC 9111: `rfc9111-no-store-on-errors`, `rfc9111-personal-is-private`, `rfc9111-read-declares-cache`, `rfc9111-validators-and-304`.
  - RFC 9457: `rfc9457-every-error-is-a-problem`, `rfc9457-members-shape`, and `rfc9457-errors-extension` (its content is cut off in the visible part).

## Relationships
- `scripts/audit/api-http/SKILL.md` and `scripts/audit/api-style/SKILL.md` read this file. The header says the RFC standards go to `api-http` and one style guide goes to `api-style`.
- Rules that Spectral or a test already guards are left out of this file. The audits name those guards in their own `SKILL.md` and skip them.
- `scripts/audit/rate-limit-keys/SKILL.md` is a graph neighbor. Nothing visible in this file describes how it interacts with the registry.

## Notes
- Budget per standard: 3–6 rules each for Google AIP and Zalando, 2–4 for an RFC, and up to 7 for `idempotency-key`. That one gets more because no Spectral rule or test guards its clauses.
- `house` requires a docs page. With no page there is no house clause.
- The theory and the list of differences live in `docs/understand/api-standards.md`. Rules point to other docs pages through `house` and `evidence`.
- `evidence` can include read-only paths into the sibling frontend repo (`../boilerplate-vue-frontend/...`). Entries with spaces or a parenthetical note are quoted strings.
- The file is YAML with inline comments, such as `# on a tier that has the account module`, which mark some evidence paths as tier-dependent.
