---
source: scripts/security/zammad-exposure.ts
source_sha256: 601e670dbbd4117dfa69286fc724850527032aa34348829155ac7521b0467162
context_sha256: 7b848feb28903125af0628263352d1744d3f172ddcfc50dab24e64f81f26404a
generated_at: 2026-12-14T10:32:23.479609+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/security/zammad-exposure.ts

## Purpose
Decides whether the Zammad image pinned in `compose.production.yaml` falls inside the vulnerable range of any published Zammad security advisory. Zammad advisories have no package ecosystem, so Dependabot never raises them. This file supplies the pure matching logic, plus a paginated GitHub fetcher, for the watcher script to use.

## Key elements
- `advisorySchema` / `ZammadAdvisory`: zod schema and type for one repository security advisory, reduced to `ghsa_id`, `html_url`, `summary`, `severity` and `vulnerabilities[]` (`vulnerable_version_range`, `patched_versions`).
- `ExposureReport`: `{ exposed, unreadable }`, both lists of advisories.
- `readZammadPin(composeText)`: extracts the plain `x.y.z` from the `ghcr.io/zammad/zammad:…@sha256:` image reference, dropping the `-NNNN` build suffix. Throws unless exactly one distinct version is found.
- `findExposure(advisories, pin)`: sorts advisories into `exposed` (any vulnerability entry matches) and `unreadable` (no vulnerabilities, a missing range, or a range that cannot be parsed).
- `fetchPage(url)`: fetches one page (100 per page) of published advisories from the GitHub API. It sends `GITHUB_TOKEN` as a Bearer token if set, throws on non-2xx, and reads the next-page URL from the `Link: rel="next"` header.
- `AdvisoryPage`: `{ body, next? }`.
- `checkZammadAdvisories(fetchPage, composeText)`: reads the pin, follows pages through the injected `fetchPage`, validates each page with zod, and returns `{ pin, exposed, unreadable }`. It throws after 50 pages (`MAX_PAGES`).
- Internal `inRange` and `inVersionList`: parse GitHub-style ranges (`>= 7.0.0, < 7.2.4-0020`) and plain version lists (`7.0.2, 7.1.0`).

## Relationships
- `scripts/security/zammad-advisories.ts` is the caller. Per the module header it reads the advisories from GitHub and asks this file whether the pin is exposed.
- `tests/unit/scripts/security/zammad-exposure.test.ts` is the unit test for this module.
- `scripts/docs/generate-role-matrix.ts` and `src/modules/users/two-factor-write.ts` are graph neighbors, but nothing in this file shows an interaction with them.

## Notes
- Unreadable ranges are reported, never skipped, because a skipped range is a missed advisory.
- A comma-separated list of full versions enumerates the affected releases. It is not ANDed like a GitHub range.
- For such a list, the pin is exposed if it is listed. It is clear only when a patched version at or below the pin settles its release line (or no listed version is on that line and the pin is at or past every patched version). Anything else is unreadable, including patched versions that sit below a listed version.
- Partial versions in a list (`7.1`) and ranges mixing operators with bare versions are unreadable. Outside a list, `6.5` is read as `6.5.0`.
- `fetchPage` is the only code that touches the network. `checkZammadAdvisories` takes it as a parameter, so callers (and tests) can inject a replacement.
- GitHub pages this list by cursor, so a `page=` parameter would be ignored. Only the `Link` header's `rel="next"` URL is followed.
- The anonymous GitHub rate limit is 60 requests an hour. `GITHUB_TOKEN` is optional and only lifts that limit.
