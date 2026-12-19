---
source: scripts/security/pending-updates.sh
source_sha256: e8a6d58238fe75f9efda61c8833a047b121ba177057d649369838a612d0d6558
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
<<<<<<< HEAD
generated_at: 2026-12-14T10:32:02.827327+00:00
=======
generated_at: 2026-12-19T06:08:10.755908+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/security/pending-updates.sh

## Purpose
<<<<<<< HEAD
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
=======
Keeps a single "Pending updates" GitHub issue current. The issue lists the open Dependabot pull requests of the backend and the paired frontend repo. It also lists version-pinned binaries that have a newer upstream release. Dependabot can't see those pins: they sit in an `ARG`, a workflow `env:` entry or a shell variable. Dependabot also never reads workflow `container:` images. It needs only `gh`, and nothing is installed, so the `issues: write` job never runs install scripts.

## Key elements
- **Usage**: `bash scripts/security/pending-updates.sh` rewrites the issue. `--print` prints the body and writes nothing.
- **Environment**:
  - `GH_TOKEN` is what `gh` authenticates with.
  - `FRONTEND_REPO` defaults to `Guebbit/boilerplate-vue-frontend`.
  - `FRONTEND_TOKEN` defaults to `GH_TOKEN`.
  - `HEADROOM_FILE` is an optional markdown file appended under "Jobs near their timeout".
- `is_newer pinned latest`: compares versions with `sort -V`, ignoring a leading `v`.
- `check name pinned latest where [released]`: appends a table row to `$behind` when upstream is ahead. It exits 1 if the pin or the upstream version is empty.
- `pin_in file regex`: extracts the first captured group of a regex from a local file with `sed`.
- `latest_release repo`: returns `tag date` of the latest GitHub release.
- `latest_tag repo prefix regex`: returns the highest matching tag via `git/matching-refs`, for projects without releases or those that need to stay in a release line.
- `dependabot_prs repo`: returns one markdown bullet per open PR by `app/dependabot` (up to 100), with title, URL and base branch.
- **Pins checked**:
  - restic, rclone, mongo-tools and supercronic in `docker/Dockerfile.backup`. Supercronic is also checked in `docker/Dockerfile`.
  - kind and kubectl in a `k8s-rig.yml` workflow file.
  - Envoy Gateway in a `k8s/rig.sh` script.
  - ZAP and testssl in an `outside-scan.yml` workflow file.
  - hadolint and kube-linter in a `ci.yml` workflow file.
  - The frontend repo's `cypress/included` image in two of its workflow files, fetched via the contents API.
- **Issue body**: either "Nothing pending", or sections for Dependabot PRs per repo and a binaries table. The headroom file is appended if it is non-empty.
- **Publishing**: finds the open issue by the `pending-updates` label and edits it. If none exists, it creates the label with `--force` and then the issue titled "Pending updates".

## Relationships
No graph neighbors. It reads other files by path and does not import them. It also reads the frontend repo's workflows over the GitHub API.

## Notes
- It runs `set -euo pipefail` and `cd`s to the repo root. A missing pin or upstream version aborts the whole run with exit 1.
- The kubectl pin follows only the newest patch of the pinned minor (the check is `v<major>.<minor>.N`), because kubectl may differ from the node by at most one minor.
- testssl publishes only a floating minor tag, so the comparison uses the minor version. A row means a new minor, and the image digest is moved by hand.
- The kubectl and mongo-tools rows have no release date, so `Released` shows `-`.
- Supercronic is checked in both Dockerfiles, so drift between them shows up as a row.
- Dependabot PR titles go into the body as text and are never executed.
- The issue is never closed. An empty week rewrites it to "Nothing pending".
- The frontend calls use `FRONTEND_TOKEN`, so a separate token can read a private frontend repo.
>>>>>>> core
