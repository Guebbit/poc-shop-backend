---
source: docker/proxy/validate-configs.sh
generated_at: 2026-12-14T09:56:13.260064+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/proxy/validate-configs.sh

## Purpose
A Bash script that validates the reverse-proxy config snippets operators include (nginx and Caddy) using the container images the repository itself pins. This means an image version bump and a snippet that the new version rejects cannot land separately. Run it with `bash docker/proxy/validate-configs.sh`. It needs a container engine (`docker` or the podman shim).

## Key elements
- **`image_in file repository`**: Reads a compose file and returns the first `image:` value whose repository matches (the optional `docker.io/` prefix is stripped). Used to find the Caddy image.
- **nginx image lookup**: Extracts the `docker.io/library/nginx:*` tag from the `FROM ... AS docs` line in `docker/Dockerfile`.
- **nginx check**: Wraps `docker/proxy/media.nginx.conf` in a minimal generated `nginx.conf` (an `events` block, plus an `http` block containing a `server` listening on 8080 that `include`s the snippet). It then runs `nginx -t` in the pinned image. The snippet has to be checked inside a server block because it is only a fragment of one.
- **Caddy snippet check**: Copies `docker/proxy/media.Caddyfile` into a temp dir. It writes a generated `Caddyfile` there with a `:8080` site that does `import media.Caddyfile` and `reverse_proxy 127.0.0.1:3000`. It then runs `caddy validate --adapter caddyfile` in the image.
- **Caddy dev edge check**: Validates `docker/proxy/edge.dev.Caddyfile` directly, mounted as `/etc/caddy/Caddyfile`, with the same Caddy image.
- Prints a `== ...` header per check and `validate-configs: all configs accepted` on success.

## Relationships
No graph neighbors; the script is standalone. It only reads files by path, relative to the repo root, and nothing in the dependency graph links to it.

## Notes
- The script `cd`s to the repo root (two levels up from its own location), so it can be run from any directory.
- It uses `set -euo pipefail`. It exits 1 with a message if no nginx image is found in `docker/Dockerfile`, or no Caddy image in `compose.override.yaml`.
- Temp files and dirs are removed by an `EXIT` trap. The trap is re-set once the Caddy temp dir exists, so it covers both.
- `import media.Caddyfile` resolves relative to the importing file, which is why the snippet and its generated site block share a directory.
- The nginx snippet's upstream is a literal address, so `nginx -t` does not need DNS resolution.
- Tool output is sent to `/dev/null`. A failing validation surfaces only as a non-zero exit, plus whatever the container prints to stderr.
