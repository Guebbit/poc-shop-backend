---
source: tests/cross-cutting/production-topology.test.ts
generated_at: 2026-12-15T06:38:29.333945+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/production-topology.test.ts

## Purpose
A guard test that reads `compose.production.yaml` and the `build` and `runtime` stages of `docker/Dockerfile` and asserts the production deployment's security posture. These properties are invisible to tests, types and lint. Examples are a writable root filesystem, a published data port, a leftover `--inspect` flag, or a dependency postinstall running during the image build. The test is deliberately narrow. Each `describe` covers a property that was actually reasoned about, not an inventory of every compose key.

## Key elements
- `PortMapping` / `ComposeFile`: types for the slice of compose YAML the test reads. They cover services (`read_only`, `cap_drop`, `cap_add`, `security_opt`, `ports`, `command`, `secrets`, `networks`, `logging` and others), top-level `secrets` and `networks` (ipam).
- `isComposeFile`: type guard on the parse result. The module throws at load time if the YAML is not an object with `services`.
- `compose`: the compose file parsed with `yaml` using `merge: true` and `maxAliasCount: 1000`.
- `wholeDockerfile`, `stageOf(name)`, `dockerfile`: `stageOf` extracts one `FROM … AS <name>` stage and throws if it is missing. `dockerfile` is the `build` and `runtime` stages joined. The dev stage is excluded because it runs lifecycle scripts on purpose.
- `OWN_CODE_SERVICES`: `app`, `worker`, `worker-heavy`, `cron`, `setup`. They share one image and one hardening verdict.
- `BACKING_SERVICES`: `database`, `cache`, `limits`, `queue`, `prometheus`, `alertmanager`, `loki`, `alloy`. These are data stores and unauthenticated UIs.
- `hostInterfaceOf(port)`: returns the bound host interface from either the string or the long `host_ip` port syntax. It returns `undefined` when none is named, which means every interface.
- `describe` blocks visible in this excerpt:
  - **Logs bounded:** every service uses the `${CONTAINER_LOG_DRIVER:-json-file}` driver with `max-size: 10m` and `max-file: 5`.
  - **Own-code hardening:** `read_only: true`, `cap_drop: [ALL]` and `no-new-privileges:true`.
  - **Data-service hardening:** `database`, `mongo-rs-init`, `cache`, `limits` and `queue` drop all capabilities and add back only `CHOWN`, `DAC_OVERRIDE`, `FOWNER`, `SETGID` and `SETUID`. They also set `no-new-privileges`.
  - **No data ports:** backing services map no ports. Every published port must bind an explicit host interface, and the test expects `127.0.0.1` for each published service, with `app` required to be among them.
  - **Database TLS:** the `database` command must name a CA file and keep client certificates optional. This reflects mongod 8.3's requirement of a chain of trust (SERVER-72839).

## Relationships
- `tests/support/paths.ts` (imported as `@tests/paths`) supplies `REPO_ROOT`, which is used to locate `compose.production.yaml` and `docker/Dockerfile`.
- `tests/support/compose-image.ts` (imported as `@tests/compose-image`) supplies `composeImage`, which is imported. Its use is not visible in the shown portion of the file.
- It also depends on the `yaml` package and on `node:fs`, `node:path` and `node:net` (`BlockList`). The shown portion does not use `BlockList`.

## Notes
- `merge: true` is load-bearing. The compose file factors shared blocks into `x-hardening` and `x-app-env` and merges them with `<<: *hardening`. Without merge keys applied, every service would look unhardened.
- The default alias limit of 100 is too low, because many services alias the shared logging, hardening and Zammad blocks.
- The port test guards against passing vacuously by asserting that `app` publishes a port. It compares an object keyed by service name, so a failure names the offending service.
- Parsing and Dockerfile slicing run at module load, so a missing file, missing stage or malformed YAML fails the whole file.
