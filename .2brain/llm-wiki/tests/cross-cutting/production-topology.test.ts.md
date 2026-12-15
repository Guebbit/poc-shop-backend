---
source: tests/cross-cutting/production-topology.test.ts
generated_at: 2026-12-14T15:28:09.916055+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/production-topology.test.ts

## Purpose
A guard test that asserts the production deployment's security posture by reading `compose.production.yaml` and the `build`/`runtime` stages of `docker/Dockerfile`. These properties (writable root, published ports, leftover `--inspect`, postinstall scripts, mis-mounted secrets) break nothing in tests, types or lint, but silently weaken production. The test reads the files on every push instead of relying on a reviewer. It is deliberately narrow: each `describe` covers a property that was actually reasoned about, not a census of every compose key.

## Key elements
- **`ComposeFile` / `PortMapping`**: types for the subset of compose fields read here (hardening, ports, secrets, networks with `ipam`, healthcheck, logging, `depends_on`, and so on). `PortMapping` covers both the short string and long `host_ip` spellings.
- **`isComposeFile`**: type guard. The module throws at load if the YAML doesn't parse to an object with `services`.
- **`compose`**: `compose.production.yaml` parsed with `yaml` using `merge: true` and `maxAliasCount: 1000`.
- **`wholeDockerfile`, `stageOf(name)`, `dockerfile`**: `stageOf` slices one `FROM … AS <name>` stage and throws if it is missing. `dockerfile` joins only the `build` and `runtime` stages, because the dev stage runs lifecycle scripts on purpose.
- **`OWN_CODE_SERVICES`**: `app`, `worker`, `worker-heavy`, `cron`, `setup`. They share one image and one hardening verdict.
- **`BACKING_SERVICES`**: `database`, `cache`, `limits`, `queue`, `prometheus`, `alertmanager`, `loki`, `alloy`. These hold data or expose unauthenticated UIs.
- **`hostInterfaceOf(port)`**: returns the host interface a port mapping binds, or `undefined` if none is named (which means all interfaces).
- **Visible test groups**:
  - Log bounding: every service uses driver `${CONTAINER_LOG_DRIVER:-json-file}` with `max-size: 10m` and `max-file: 5`.
  - Own-code hardening: `read_only: true`, `cap_drop: [ALL]` and `no-new-privileges:true`.
  - Data-service hardening: `database`, `mongo-rs-init`, `cache`, `limits` and `queue` drop ALL capabilities, add back only `CHOWN`, `DAC_OVERRIDE`, `FOWNER`, `SETGID` and `SETUID`, and set `no-new-privileges`.
  - No data ports: backing services map no ports. Every published port, including `app`'s, must bind an explicit host interface, `127.0.0.1`.
  - Database wire TLS: starts a check on the `database` command (names a CA file, keeps client certificates optional).
  - The visible content ends partway through this last group.

## Relationships
- `@tests/paths` (`tests/support/paths.ts`): supplies `REPO_ROOT`, used to locate `compose.production.yaml` and `docker/Dockerfile`.
- `@tests/compose-image` (`tests/support/compose-image.ts`): imports `composeImage`. The visible portion doesn't show how it is used.

## Notes
- `merge: true` is load-bearing. Without it, `<<: *hardening` stays an ordinary key and every service looks unhardened, so the whole file would go red after a refactor that changed nothing.
- The raised `maxAliasCount` is intentional, because many services alias the shared logging, hardening and Zammad blocks.
- The published-port test asserts that `app` is among the published services, so it cannot pass vacuously. Failures are keyed by service name.
- Mongo's `--tlsCAFile` requirement is tied to SERVER-72839 (mongod 8.3 refuses `requireTLS` without a chain of trust).
- `BlockList` from `node:net` is imported, but its use isn't visible in the shown portion.
