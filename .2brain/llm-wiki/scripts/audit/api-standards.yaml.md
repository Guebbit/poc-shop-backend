---
source: scripts/audit/api-standards.yaml
<<<<<<< HEAD
source_sha256: d5c56b4c5d7c466fd13cd666491fb72ead270627d6752a74bddada0a50f73166
context_sha256: 15ee59a4d3ff7b9e1a2c98e6ae46d973b22d855dceedc931d37fadffec4684c7
generated_at: 2026-12-14T10:11:57.052981+00:00
=======
source_sha256: d7e8324011daa153c602a982e17e2fe67c0c1380ea926f2a9a78aa7ed293dc99
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T06:01:12.629376+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/api-standards.yaml

## Purpose
<<<<<<< HEAD
A rule registry for API-standards audits. Two audits read it: `api-http` judges the eight HTTP web standards, and `api-style` judges one style guide (Zalando, unless the API clearly leans Google AIP). It has the same top shape as `compliance-rules.yaml` (`version`, `rules`), but each rule has different fields. Rules that Spectral or a test already guards are deliberately left out.

## Key elements
- `version: 1` and `rules:` — the top-level structure.
- Per-rule fields:
  - `id` — `<standard>-<what>`, unique.
  - `standard` — one of rfc9110, rfc9111, rfc9457, rfc5789, rfc7396, rfc6585, ratelimit-headers, idempotency-key, google-aip, zalando.
  - `section` — the name of the part of the standard the rule comes from.
  - `rule` — what the standard says, with its BCP 14 keyword in capitals. A clause with no keyword is judged as a MUST.
  - `house` — `null`, or one sentence the API promises beyond `rule`, ending in a `docs/…#anchor`. It never takes a `difference` and is not counted in the budget.
  - `source` — one URL or a list of URLs. The audit re-reads each one, and the clause that holds the MUST comes first.
  - `evidence` — where to look: contract JSONPaths in the root `openapi.yaml`, code paths and docs pages.
  - `lint` — `possible` means a mechanical finding is reported only, never turned into a Spectral rule. `no` means judgement only.
  - `difference` — `null`, an id or a list of ids pointing to rows of "Where we differ" in `docs/understand/api-standards.md`. A matching finding is reported as KNOWN-DIFFERENCE, not as a violation.
- Rules visible in this part of the file:
  - RFC 9110: `rfc9110-get-safe`, `rfc9110-delete-no-body`, `rfc9110-created-means-created`, `rfc9110-conditional-requests`.
  - RFC 9111: `rfc9111-no-store-on-errors`, `rfc9111-personal-is-private`, `rfc9111-read-declares-cache`, `rfc9111-validators-and-304`.
  - RFC 9457: `rfc9457-every-error-is-a-problem`, `rfc9457-members-shape`, and the start of `rfc9457-errors-extension`.
- Budget: 3–6 rules each for Google AIP and Zalando, 2–4 for an RFC, and up to 7 for idempotency-key, because no Spectral rule or test guards its clauses.

## Relationships
- `scripts/audit/api-http/SKILL.md` reads the RFC and header-based standards in this registry. The header comment names it as the audit for the eight HTTP web standards.
- `scripts/audit/api-style/SKILL.md` reads the `google-aip` or `zalando` rules. It decides which guide applies, and the header says the skill describes how.
- Both skills name the Spectral rules and tests that already guard a clause, and skip those clauses. This is why the guarded clauses are absent from this file.

## Notes
- A `MAY` clause is still included, because it cannot fail.
- A `house` clause never takes a `difference`. Exceptions are written into the sentence itself.
- `evidence` paths point into the root `openapi.yaml`, `src/`, `tests/` and `docs/`. Some point at the sibling `../boilerplate-vue-frontend`, marked read-only. Some entries carry inline comments such as `# on a tier that has the account module`.
- `difference` ids and `house` anchors refer to rows and pages in `docs/understand/api-standards.md` and other `docs/` pages.
- A rule can cite several sources. For example, `rfc9111-validators-and-304` cites both RFC 9110 §15.4.5 and RFC 9111 §4.3.4.
=======
A rule registry for API-standards audits. Two audits read it: one judges the eight HTTP web standards, and the other judges one style guide (Zalando, unless the API clearly leans Google AIP). It has the same top shape as the compliance rules registry (`version`, `rules`), but the per-rule fields differ.

## Key elements
- `version: 1` and `rules:`, the top-level keys.
- Per-rule fields:
  - `id`: `<standard>-<what>`, unique.
  - `standard`: one of `rfc9110`, `rfc9111`, `rfc9457`, `rfc5789`, `rfc7396`, `rfc6585`, `ratelimit-headers`, `idempotency-key`, `google-aip`, `zalando`.
  - `section`: the part of the standard the rule comes from, given as a name rather than a number.
  - `rule`: what the standard says, with its BCP 14 keyword in capitals. MAY clauses are included, but they cannot fail. A clause with no keyword is written as the standard states it and judged as a MUST.
  - `house`: null, or one sentence the API promises beyond `rule`. It must end with a `docs/…#anchor` that promises it. It never takes a `difference`, and it does not count toward the budget.
  - `source`: a URL or list of URLs. The clause holding the MUST comes first, and the audit re-reads each one.
  - `evidence`: where to look. This can be contract JSONPaths in the root `openapi.yaml`, code paths, or docs pages. Some entries point at the sibling `../boilerplate-vue-frontend` repo as read-only.
  - `lint`: `possible` means a mechanical finding is reported only and never turned into a Spectral rule. `no` means judgement only.
  - `difference`: null, an id, or a list of ids. These are rows of "Where we differ" in the API-standards theory doc. A match is reported as KNOWN-DIFFERENCE, not as a violation.
- The visible rules are grouped by standard:
  - RFC 9110: `rfc9110-get-safe`, `rfc9110-delete-no-body`, `rfc9110-created-means-created`, `rfc9110-conditional-requests`.
  - RFC 9111: `rfc9111-no-store-on-errors`, `rfc9111-personal-is-private`, `rfc9111-read-declares-cache`, `rfc9111-validators-and-304`.
  - RFC 9457: `rfc9457-every-error-is-a-problem`, `rfc9457-members-shape`, and `rfc9457-errors-extension`.

## Relationships
The graph shows no neighbors, so this file has no tracked dependencies. It is plain data read by the two audits named above, and it does not import or call anything.

## Notes
- Rules that Spectral or a test already guards are deliberately absent. The audits name those guards in their own documentation and skip them.
- Budget per standard: 3–6 rules for Google AIP and Zalando, 2–4 for an RFC, and up to 7 for `idempotency-key`, because no Spectral rule or test guards its clauses.
- A `house` clause needs a docs page. Without a page there is no house clause.
- `lint: possible` findings are only reported. They never become Spectral rules.
- Some `evidence` entries carry inline comments (for example, "on a tier that has the account module"), so not every path exists on every tier.
>>>>>>> core
