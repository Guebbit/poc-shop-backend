---
source: scripts/security/zammad-advisories.ts
source_sha256: 659130d5ddbff071152e3cd06187f89f77478cfda36feab67af34e40ac717f5c
context_sha256: 6227b13bea4070d45e1608486edd4f2c3a3e7266749e3de940929f86edf4e585
generated_at: 2026-12-14T10:32:14.867300+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/security/zammad-advisories.ts

## Purpose
The daily Zammad advisory watcher, run as `npm run tool -- security:zammad-advisories`. It reads Zammad's published security advisories from GitHub, compares their vulnerable version ranges with the image pinned in `compose.production.yaml`, and sets a non-zero exit code when the pin is exposed or the result is uncertain. A GitHub Actions workflow (`zammad-advisories.yml`) turns that exit code into a single tracking issue.

## Key elements
- `COMPOSE_FILE` — constant `'compose.production.yaml'`, read relative to the working directory (the repo root, as with every `npm run`).
- `describe(advisory)` — formats one advisory as a line: GHSA id, severity (`unrated` if missing), summary, and URL.
- Top-level promise chain — runs `checkZammadAdvisories(fetchPage, readFileSync(COMPOSE_FILE, 'utf8'))` and reports the result:
  - No exposed and no unreadable advisories: logs that no published advisory covers the pinned version, and exits normally (0).
  - Exposed advisories: logs them to stderr with a pointer to `docs/operate/zammad.md#security-releases` on how to bump the pin.
  - Unreadable ranges: logs them to stderr as "check by hand".
  - Sets `process.exitCode` to `2` if any are exposed, otherwise `1`.
- `.catch(failScript)` — any other failure goes through the shared failure handler.

## Relationships
- `scripts/security/zammad-exposure.ts` — supplies `checkZammadAdvisories`, `fetchPage`, and the `ZammadAdvisory` type. All comparison logic lives there. This file only does the GitHub fetch wiring, the disk read, and the output.
- `scripts/fail-script.ts` — supplies `failScript`, the catch handler for unexpected errors (the header documents these as exit 1).
- `tests/unit/scripts/security/zammad-advisories.test.ts` — the unit test associated with this script.

## Notes
- Exit codes are meaningful. `2` means the pin is inside a vulnerable range, and the workflow names its issue after that. `1` means the watcher could not decide (unreadable range) or something else failed.
- If a range is unreadable and an advisory is also exposed, the exit code is still `2`, but both lists are printed.
- The script runs as a side effect on import, with no exported API. It starts the check immediately.
