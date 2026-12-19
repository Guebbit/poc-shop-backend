---
source: tests/cross-cutting/production-topology.test.ts
generated_at: 2026-12-19T12:33:23.711657+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/production-topology.test.ts

## Purpose
A guard test that reads `compose.production.yaml` and the `build` and `runtime` stages of `docker/Dockerfile` and asserts the production deployment's security posture. These properties are invisible to unit tests, type checks and lint, so a regression such as a writable root, a published database port or a leftover `--inspect` flag would otherwise only show up in production. It is deliberately narrow. Each `describe` covers a property that was actually reasoned about, not a census of every compose key.

## Key elements
- **`ComposeFile` / `PortMapping`**: types for the compose fields the file reads (hardening flags, ports, secrets, networks, logging and so on). `PortMapping` covers both the short string and the long `host_ip` spelling.
- **`isComposeFile`**: type guard that narrows the result of `yaml`'s `parse`.
- **`compose`**: the parsed compose file. It is parsed with `merge: true`, so the `<<: *hardening` merge keys that share the `x-hardening` and `x-app-env` blocks are applied. It also uses `maxAliasCount: 1000`, because many services alias the same blocks. The module throws at load time if the YAML is not an object.
- **`wholeDockerfile`, `stageOf(name)`, `dockerfile`**: `stageOf` slices one `FROM … AS <name>` stage out of the Dockerfile and throws if the stage is missing. `dockerfile` joins the `build` and `runtime` stages. The dev stage is excluded because it runs lifecycle scripts on purpose.
- **`OWN_CODE_SERVICES`**: `app`, `worker`, `worker-heavy`, `cron` and `setup`. These share one image and one hardening verdict.
- **`BACKING_SERVICES`**: `database`, `cache`, `limits`, `queue`, `prometheus`, `alertmanager`, `loki` and `alloy`. These hold data or expose unauthenticated UIs.
- **`hostInterfaceOf(port)`**: returns the host interface a port mapping binds, or `undefined` when none is named, which compose treats as every interface.
- **Visible checks**:
  - Every service caps its log files: driver `${CONTAINER_LOG_DRIVER:-json-file}`, `max-size` 10m and `max-file` 5.
  - Own-code services are `read_only`, use `cap_drop: [ALL]` and set `no-new-privileges:true`.
  - Data services (`database`, `mongo-rs-init`, `cache`, `limits`, `queue`) drop all capabilities and add back only `CHOWN`, `DAC_OVERRIDE`, `FOWNER`, `SETGID` and `SETUID`.
  - Backing services map no host ports.
  - Every published port binds `127.0.0.1`, and `app` must be among the published ones.
  - The `database` command must name a CA file and keep client certificates optional, so that mongod can boot with wire TLS.
- The file continues past the visible portion. The remaining tests, including the Dockerfile and `composeImage` checks, are not described here.

## Relationships
- `@tests/paths` (`tests/support/paths.ts`): supplies `REPO_ROOT`, which the file uses to locate `compose.production.yaml` and `docker/Dockerfile`.
- `@tests/compose-image` (`tests/support/compose-image.ts`): `composeImage` is imported for image-related assertions in the later part of the file.

## Notes
- Without `merge: true`, every service would read as unhardened and the whole file would fail after a refactor that changed nothing about the deployment.
- Failure messages are keyed by service name. For example, the published-port check compares objects keyed by service so a failure names the service that opened itself to every interface.
- The `app` presence check in the published-ports test stops the test passing vacuously when nothing is published.
