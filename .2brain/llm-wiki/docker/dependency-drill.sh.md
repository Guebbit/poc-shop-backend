---
source: docker/dependency-drill.sh
source_sha256: 53269b38329a8c341dab626ed87cc829a51f4100336f14016b9087e8593a38a7
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T10:24:25.704520+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/dependency-drill.sh

## Purpose
An end-to-end drill that shows what the app does while one of its backing services is down. It runs on the real production compose file, with a throwaway client and a mailpit container standing in for a mail server. For `database`, `cache`, `queue` and `limits` (the rate-limit Redis), one at a time, it checks that the app stays within its documented behaviour. A surprise is recorded as a FINDING: a card for the owner, never an auto-fix. Any finding makes the drill exit 1. Run it with `npm run dependency:drill`. The docs are in `docs/operate/dependency-drill.md`.

## Key elements
- **Per-service sequence** (`drill`): the drill runs these steps for each service.
  1. Baseline: `/readyz` is 200, a read answers 404 `LOCALE_LANGUAGE_NOT_FOUND`, and a signup answers 201. A failure here calls `die`, because it means the drill itself is broken.
  2. Stop the service. `/readyz` should be 503 for the database and 200 for the other three.
  3. A read and a write must each answer inside the budget. The database gives 503. The others give 404 for the read and 2xx for the signup.
  4. A signup made meanwhile is held, not lost.
  5. Start the service. `/readyz` returns to 200, a new signup gives 201, and the held mail must reach the sink.
- **`limits` extras**: `fallback_total` reads `rate_limit_store_fallback_total` from `/observability/metrics`. It sums only the `signup-*` namespaces and uses the client's `metrics_token` secret as a bearer token. The counter must rise while the service is down.
- **`step`, `die`, `finding`**: `step` prints a heading. `die` aborts when the drill is broken. `finding` records an app surprise in `FINDINGS` and carries on.
- **`cleanup`** (an EXIT trap): removes the stack, its volumes, the drill image and the temp and client directories. It prints `DEPENDENCY DRILL PASSED`, or the list of findings, or the exit code.
- **`compose`**: runs `$ENGINE compose` with a project-specific env file and a generated overlay, layered last, on top of the production compose files.
- **`call`**: a curl wrapper that sets `status` and `millis`, and leaves the body and headers in the temp directory. It sends `$TOKEN` as a bearer credential when set. It reports status 000 after 30 s without an answer.
- **`read_messages`, `signup`, `mails_for`**:
  - `read_messages` reads the messages of a nonexistent locale, so the response cache cannot answer.
  - `signup` creates a unique throwaway account.
  - `mails_for` counts the messages the mailpit API holds for an address.
- **`wait_readyz`, `wait_mail`**: poll until `/readyz` gives the wanted status or a mail arrives. They allow `RECOVERY_SECONDS` (default 180).
- **`expect_answer`**: checks the status (an exact value or `2xx`) and that the call took no longer than `ANSWER_BUDGET_MS` (6000 ms). A miss is recorded as a finding.
- **Config**:
  - `CONTAINER_ENGINE` (default `podman`).
  - `DEPENDENCY_DRILL_PORT` (3997), `DEPENDENCY_DRILL_MAIL_PORT` (3998) and `DEPENDENCY_DRILL_RECOVERY_SECONDS`.
  - `DEPENDENCY_DRILL_KEEP`, which skips cleanup.
  - The project name `boilerplate-dependency-drill-$$` and the image `boilerplate-api:dependency-drill-$$`.

## Relationships
- The graph lists no neighbours for this file, so it has no tracked interactions with other files.
- From its own text, it sources a sibling helper script for `drill_container_of` and `drill_remove_project`. It also layers the production compose files and reads the mailpit image pin from the development compose override. It creates a gitignored client directory under `clients/`.

## Notes
- After the per-service drills, a final scenario runs with the rate-limit Redis down and the note-create budget set to 3. Four note creates by one editor must answer 201, 201, 201, then 429 with a `Retry-After` header. This shows the budget refuses from process memory, not only counts.
- A plain account has no note rule, so the drill gives its throwaway account the `editor` role by hand. The same write sets the authenticator mark, only to pass the staff-role gate in a throwaway stack (see `docs/modules/account-two-factor.md`).
- The script's text is cut off in the material I was given, so I have not described how the stack is built or how the drill is finished.
- `/readyz` for the database reads only the Mongo connection. For the other services the drill waits 10 s before checking `/readyz`, because the app has no signal to react to.
- Every container carries `crew=boilerplate`, so a leftover can be traced to its owner.
- The drill exits 0 only when `PASS` is 1 and there are no findings. Findings alone print a "TO CARD" list.
