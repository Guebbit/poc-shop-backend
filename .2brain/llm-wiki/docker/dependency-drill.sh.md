---
source: docker/dependency-drill.sh
<<<<<<< HEAD
source_sha256: 53269b38329a8c341dab626ed87cc829a51f4100336f14016b9087e8593a38a7
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T09:49:30.528503+00:00
=======
generated_at: 2026-12-19T05:57:25.142011+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# docker/dependency-drill.sh

## Purpose
<<<<<<< HEAD
An end-to-end drill that shows what the app does while one of its backing services is down. It runs against the real production compose setup, with a throwaway client and a mailpit container in place of a mail server. For each of `database`, `cache`, `queue` and `limits` (the rate-limit Redis), one at a time, it checks baseline behavior, stops the service, checks degraded behavior, restarts the service, and checks recovery. Surprises are recorded as FINDINGS, not auto-fixed, and any finding makes the drill exit 1. Run it with `npm run dependency:drill`.

## Key elements
- **Config variables**: `ENGINE` (`CONTAINER_ENGINE`, default `podman`), `PROJECT` (`boilerplate-dependency-drill-$$`), `PORT` (`DEPENDENCY_DRILL_PORT`, default 3997), `MAIL_UI_PORT` (`DEPENDENCY_DRILL_MAIL_PORT`, default 3998), `IMAGE`, and `MAILPIT_IMAGE`. `MAILPIT_IMAGE` is read from `compose.override.yaml` with `sed`. `ANSWER_BUDGET_MS=6000` is the per-answer time budget. `RECOVERY_SECONDS` (default 180) is the recovery wait.
- **`step`, `die`, `finding`**: `step` prints a heading. `die` aborts because the drill itself is broken. `finding` appends to `FINDINGS` and prints to stderr, and the drill continues.
- **`cleanup`** (EXIT trap): runs `compose down -v`, calls `drill_remove_project`, removes the image, and deletes the tmp dir. It then prints either a PASSED line (exit 0 and `PASS=1`), the list of findings, or a "did not pass" line. `DEPENDENCY_DRILL_KEEP` skips the teardown.
- **`compose`**: wraps `$ENGINE compose` with the client's `.env` and the compose files plus a generated overlay in the temp dir.
- **`container_of`**: delegates to `drill_container_of`.
- **`call`**: a curl wrapper taking method, path and optional JSON body. It sets `status` and `millis`, writes the body to `$TMP/body` and the headers to `$TMP/headers`, and sends `$TOKEN` as a bearer credential when set. A call with no answer in 30 s is status 000.
- **`read_messages`**: GETs `/locales/qaa-x-drill<N>/messages`, a language nobody asked for. It always misses the response cache and expects a 404.
- **`signup`**: POSTs `/account/signup` with a generated password and sets `email`.
- **`mails_for`, `wait_mail`**: count messages for an address through the mailpit search API, and poll until one arrives.
- **`wait_readyz`**: polls `/readyz` until it returns the wanted status.
- **`expect_answer`**: checks a status (`2xx` matches by first digit) and the time budget, and records a finding on mismatch.
- **`fallback_total`**: sums `rate_limit_store_fallback_total` over `signup-*` namespaces from `/observability/metrics`. It authenticates with the client's `metrics_token` secret.
- **`drill <service> <ready_down>`**: runs the three phases for one service.
  - Baseline: `/readyz` is 200, a read gives 404 with `LOCALE_LANGUAGE_NOT_FOUND`, and a signup gives 201.
  - Stopped: `/readyz` is 503 for the database and 200 for the others. A read gives 404, or 503 for the database. A signup gives 2xx, or 503 for the database. For `limits`, the fallback counter must rise.
  - Restarted: `/readyz` returns to 200, a read and a write work again, and the mail for the post-restart signup reaches the sink. The mail for the signup made while the service was down must also arrive when that signup was accepted (2xx).

## Relationships
This file has no graph neighbors. It sources a helper script (`drill_remove_project` and `drill_container_of` come from it), reads the mailpit image pin from the development compose override, and reads the generated client under `clients/$PROJECT/` (`.env` and `secrets/metrics_token`). These are runtime or source-time dependencies, not tracked dependency-graph links.

## Notes
- Only the `drill` function is visible in the part of the file shown here. The orchestration that sets `PASS=1` and the overlay/client setup are not visible.
- The header says that after the four dependency passes, the drill sets the rate-limit Redis down again and sets the note-create budget to 3. Four note creates by an editor should then answer 201, 201, 201 and 429 with `Retry-After`. The throwaway account is given the `editor` role and an authenticator mark by hand.
- Containers carry `crew=boilerplate`, so leftovers can be traced to their owner.
- The client directory under `clients/` is gitignored, holds generated secrets, and is removed at exit.
- The `limits` fallback check sums only `signup-*` namespaces, because those are the budgets the drill's own signups hit.
- `/readyz` for `database` is checked by waiting up to 60 s for 503. For the other services the drill sleeps 10 s and then checks once.
=======
An end-to-end drill that shows what the app does while one backing service is down. It runs against the real production compose setup, using a throwaway client and a mailpit container in place of a mail server. For `database`, `cache`, `queue` and `limits` (the rate-limit Redis), it stops the service, checks the app's behaviour, restarts the service and checks recovery. The drill only reports. Anything the docs don't promise is recorded as a FINDING for the owner to card, never auto-fixed, and any finding makes the drill exit 1. Run it with `npm run dependency:drill`. Docs are in `docs/operate/dependency-drill.md`.

## Key elements
- **Config**: `CONTAINER_ENGINE` (default `podman`), `DEPENDENCY_DRILL_PORT` (3997), `DEPENDENCY_DRILL_MAIL_PORT` (3998), `DEPENDENCY_DRILL_RECOVERY_SECONDS` (180) and `DEPENDENCY_DRILL_KEEP` (skips cleanup). `ANSWER_BUDGET_MS` is 6000, the 5 s server-selection limit plus 1 s. The project name and image tag include the PID (`$$`). The mailpit image is read from the pin in the development compose override.
- **`step`, `die`, `finding`**: `step` prints a heading. `die` means the drill itself is broken. `finding` records an app surprise in `FINDINGS` and carries on.
- **`cleanup`** (EXIT trap): unless `DEPENDENCY_DRILL_KEEP` is set, it runs `compose down -v`, `drill_remove_project`, removes the image and deletes the tmp dir. It prints `DEPENDENCY DRILL PASSED` only if the exit code is 0 and `PASS` is 1. Otherwise it lists the findings or prints a generic "did not pass".
- **`compose`**: wraps `$ENGINE compose` with the base and production compose files and a generated overlay in the tmp dir. The overlay layers the labels and the mailpit sink. It uses the env file from the drill's generated client directory.
- **`container_of`**: resolves a service's container id through `drill_container_of`.
- **`call`**: a curl wrapper that sets `status` and `millis` and writes the body and headers under the tmp dir. It sends `$TOKEN` as a bearer credential when set. No answer in 30 s gives status `000`.
- **`read_messages`**: GETs `/locales/qaa-x-drill<N>/messages`, a language nobody asked for. This avoids the response cache, so the read really touches the database. Healthy, it answers 404 with `LOCALE_LANGUAGE_NOT_FOUND`.
- **`signup`**: POSTs `/account/signup` with a unique generated email and password. It sets `email`.
- **`mails_for`, `wait_mail`**: count messages in the mailpit API for an address, and poll until one arrives.
- **`wait_readyz`**: polls `/readyz` until it answers the wanted status or times out.
- **`expect_answer`**: checks the status (`2xx` matches on the first digit) and the time budget. A miss becomes a finding.
- **`fallback_total`**: sums `rate_limit_store_fallback_total` over `signup-*` namespaces. It scrapes `/observability/metrics` with the client's `metrics_token` secret.
- **`drill <service> <ready_down>`**: runs the three phases for one service.
  - Baseline: `/readyz` is 200, a read gives 404 and a signup gives 201.
  - Stopped: `/readyz` is 503 for the database (polled up to 60 s) and 200 for the others, after a 10 s wait. The read answers 503 for the database and 404 otherwise. The signup answers 503 for the database and 2xx otherwise. For `limits`, the fallback counter must rise.
  - Restarted: `/readyz` returns to 200, a read and a signup work, and the mail from the signup made while the service was down must reach the sink.

The visible part of the file ends inside the next section, which begins with a "Writes" comment.

## Relationships
- Sources `docker/drill-lib.sh` for `drill_remove_project` and `drill_container_of`.
- Uses a generated, gitignored client directory under `clients/` for the `.env` file and the `metrics_token` secret.
- Is invoked by `npm run dependency:drill`.

## Notes
- It needs `curl`, `node`, `awk`, `openssl` and a container engine (podman by default).
- Every container is labelled `crew=boilerplate`, so a leftover can be traced to its owner.
- Cleanup removes the stack, volumes, image and client directory whatever happened, unless `DEPENDENCY_DRILL_KEEP` is set.
- After the per-service drills, a final check runs with the rate-limit Redis down and the note-create budget set to 3. Four note creates by a signed-in editor must answer 201, 201, 201 and 429 with a `Retry-After`. The drill gives its throwaway account the `editor` role by hand, and also sets the authenticator mark so it passes the staff-role gate (`docs/modules/account-two-factor.md`). This is described in the header comments. The code that does it is past the visible part of the file.
- Exit semantics: `die` exits 1 at once. Findings let the drill continue but make it fail.
>>>>>>> core
