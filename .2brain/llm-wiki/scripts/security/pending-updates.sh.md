---
source: scripts/security/pending-updates.sh
source_sha256: e8a6d58238fe75f9efda61c8833a047b121ba177057d649369838a612d0d6558
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T10:45:33.738415+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/security/pending-updates.sh

## Purpose
Keeps a single "Pending updates" GitHub issue current. It lists the open Dependabot pull requests of the backend and frontend repos. It also lists version-pinned binaries that have a newer upstream release. Dependabot can't see those pins, which sit in a Dockerfile `ARG`, a workflow `env:` entry or a shell variable. It also never reads workflow `container:` images. The script covers both gaps. Its documentation is at `docs/operate/dependency-drill.md`.

## Key elements
- **Usage:** with no argument it rewrites the issue, which needs `issues: write`. `--print` prints the body and writes nothing.
- **Environment:**
  - `GH_TOKEN` is what `gh` authenticates with.
  - `FRONTEND_REPO` defaults to `Guebbit/boilerplate-vue-frontend`.
  - `FRONTEND_TOKEN` defaults to `GH_TOKEN`.
  - `HEADROOM_FILE` is an optional markdown file appended under "Jobs near their timeout".
  - `GITHUB_REPOSITORY` is used when set. Otherwise the backend repo comes from `gh repo view`.
- `is_newer pinned latest`: compares versions with `sort -V` and ignores a leading `v`.
- `check name pinned latest where [released]`: appends a table row to the `behind` accumulator when upstream is ahead. It exits 1 if the pin or the upstream version is empty.
- `pin_in file regex`: extracts the first regex capture from a file in the checkout, using `sed`.
- `latest_release repo`: returns `tag date` from the GitHub "latest release" API.
- `latest_tag repo prefix regex`: returns the highest matching tag via `matching-refs`. It is used for projects with no releases, or to stay inside a release line.
- **Binaries checked:**
  - restic, rclone and mongo-tools, from the backup Dockerfile.
  - supercronic, checked in both the main Dockerfile and the backup Dockerfile.
  - kind, and kubectl (newest patch within the pinned minor), from the k8s rig workflow.
  - Envoy Gateway, from the rig script.
  - ZAP and testssl, from the outside-scan workflow.
  - hadolint and kube-linter, from the CI workflow.
  - `cypress/included` in two workflow files of the frontend repo, fetched through the contents API.
- `dependabot_prs repo`: runs `gh pr list` for open `app/dependabot` PRs and prints one bullet per PR.
- **Issue body:** it is either "Nothing pending" or a set of sections:
  - Dependabot PRs per repo.
  - A table of pinned binaries behind upstream.
  - An optional "Jobs near their timeout" section from `HEADROOM_FILE`.
- **Issue write:** it finds the open issue by the `pending-updates` label and edits it. If none exists, it creates the label with `--force` and then the issue titled "Pending updates".

## Relationships
No graph neighbors. It interacts only with the GitHub API through `gh`, and it reads pins from files in the checkout that it names directly. Its issue text says a weekly workflow rewrites the issue. That workflow also produces the optional `HEADROOM_FILE`.

## Notes
- It `cd`s to the repo root, two levels above the script, so the pin paths are relative to the root.
- The regexes are anchored to exact line formats. If a pin's format changes, `pin_in` returns empty and the script aborts with an error. It does not skip that binary.
- The `kubectl` row has no release date, so it shows `-`. The same goes for mongo-tools.
- testssl publishes only a floating minor tag, so a row means a new minor version. The image digest is updated by hand.
- The issue is found by label, never by title, and is never closed. An empty week rewrites it to "Nothing pending".
- It needs only `gh` and runs no npm install. The workflow that runs it holds `issues: write`, so that job must never run install scripts.
- Dependabot PR titles are inserted as text and never run as commands.
