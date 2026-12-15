---
source: scripts/security/pending-updates.sh
source_sha256: f603663aaf43062b467d6f62b364277dafb34c256acc60225424e279fdaf3433
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T10:32:02.827327+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/security/pending-updates.sh

## Purpose
Keeps a single "Pending updates" GitHub issue current. It lists the open Dependabot pull requests of the backend and frontend repos, plus version-pinned binaries whose upstream release is newer. Dependabot can't see these pins (an `ARG`, an `env:` entry, a shell variable) and never reads a workflow's `container:` images. Only `gh` is required. The script is meant to run from a workflow holding `issues: write`.

## Key elements
- **Usage**: `bash scripts/security/pending-updates.sh` rewrites the issue. `--print` prints the body and writes nothing.
- **Environment**: `GH_TOKEN` (used by `gh`), `FRONTEND_REPO` (default `Guebbit/boilerplate-vue-frontend`), `FRONTEND_TOKEN` (defaults to `GH_TOKEN`). The backend repo comes from `GITHUB_REPOSITORY`, falling back to `gh repo view`.
- `is_newer pinned latest` — compares versions with `sort -V`, ignoring a leading `v`.
- `check name pinned latest where [released]` — appends a Markdown table row to `$behind` when upstream is ahead. It exits 1 if the pin or the upstream version is empty.
- `pin_in file regex` — returns the first capture group of a `sed -E` match in a local file.
- `latest_release repo` — returns `tag date` from the GitHub "latest release" API.
- `latest_tag repo prefix regex` — returns the highest matching tag, for projects without releases or with a release line to stay in.
- `dependabot_prs repo` — returns one bullet per open PR by `app/dependabot` (limit 100), with title, URL and base branch.
- **Checked pins**:
  - `docker/Dockerfile.backup`: restic, rclone, mongo-tools and supercronic.
  - `docker/Dockerfile`: supercronic.
  - The `k8s-rig` workflow file: kind and kubectl.
  - `k8s/rig.sh`: Envoy Gateway (`EG_VERSION`).
  - The `outside-scan` workflow file: ZAP and testssl.
  - The `ci` workflow file: hadolint and kube-linter.
  - The frontend repository's Lighthouse and visual workflow files: the `cypress/included` image, fetched through the contents API.
- **Issue writing**: the script builds the body, then edits the open issue labelled `pending-updates`. If there is none, it creates the label (`--force`) and the issue titled "Pending updates".

## Relationships
No graph neighbors. It reads the files listed above in this checkout and the frontend's workflow files over the GitHub API. It does not interact with any other file in the dependency graph.

## Notes
- It runs with `set -euo pipefail` and does `cd` to the repo root. A missing pin or upstream version aborts the run, so a renamed `ARG` or `env:` key breaks it until the regex is updated.
- kubectl is tracked only within the pinned minor, because it may differ from the node by at most one minor. Its row has no release date (`-`).
- testssl publishes only a floating minor tag, so a row means a new minor. The digest is bumped by hand.
- mongo-tools and kubectl use tags rather than releases.
- supercronic is checked in both Dockerfiles, so drift between them shows up as separate rows. Every `cypress/included` pin in each frontend workflow is checked.
- The issue is found by label and never closed. An empty week rewrites it to "Nothing pending (checked DATE)."
- Dependabot PR titles are inserted as text, not executed.
- The frontend is read with `FRONTEND_TOKEN`, which matters when `GH_TOKEN` cannot read that repository.
