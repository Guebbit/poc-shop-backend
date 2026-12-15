---
source: src/modules/tasks/module.yaml
source_sha256: 22d63b602517ebe876468a4ce376fd7587b4dc754328c492d3fe88fd07b14a31
context_sha256: b96ffadcda1d4b368aa01caef3c0378d57ca697fb5e372e4b38f567e163a7aaa
generated_at: 2026-12-14T14:23:52.057515+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/module.yaml

## Purpose
Declarative manifest for the `tasks` module. It describes the module as "situations someone must take and close": contact messages and system-opened tasks, routed to staff who hold the matching permission set. It declares the module's metadata, dependencies, scheduled job, and rate limits.

## Key elements
- **`summary` / `subdomain` / `tags`**: a one-line description, subdomain `generic`, and tag `tier:shop`.
- **`dependsOn`**: modules this one relies on:
  - `access`: the roles of a person a task may be assigned to.
  - `account`: subscribes to its events (a data export failed or became ready).
  - `users`: the assignee's name, and whether a person exists to be given a task.
- **`jobs.sweepTasksOverdue`**: job `sweep:tasks-overdue`, scheduled `40 6 * * *`. It notifies the staff who work a task's kind once when an open task is three days from its due date and once more when it passes it. Tasks closed before the sweep are skipped, and tasks already notified are never notified again.
- **`rateLimits`**: three contact-submission limits, all `audited: true`, all with `windowMs: shared`, and all spent on success:

| Key | Namespace | Env var | Default max | Scope |
|---|---|---|---|---|
| `submissions` | `submissions` | `NODE_SUBMISSION_RATE_LIMIT_MAX` | 5 | one address |
| `submissionIdentity` | `submission-identity` | `NODE_SUBMISSION_RATE_LIMIT_EMAIL_MAX` | 5 | one sender email |
| `submissionBlock` | `submission-block` | `NODE_SUBMISSION_RATE_LIMIT_BLOCK_MAX` | 20 | one address block |

## Relationships
- `module.ts` is the module's TypeScript counterpart. This manifest declares the job and rate limits by name, but the file content doesn't show how they are wired up.
- `openapi.yaml` and `asyncapi.domain-events.yaml` are the module's HTTP API and domain-event contracts. The `account` dependency's event subscription (export failed or ready) relates to the event side.

## Notes
- The `submissions` limit is spent only by a successful, well-formed post. The manifest's rationale is that a well-formed post is the abuse being bounded, not a failed one.
- Each limit's default can be overridden through its environment variable.
- The window length is `shared` for all three, so it is not set in this file.
