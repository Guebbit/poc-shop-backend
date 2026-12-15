---
source: docker/proxy/validate-configs.sh
source_sha256: be30c3ef06e626234b63b3fb028a934c985dd2d5182beb03183eb7b3d995593a
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-15T05:52:07.495996+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/proxy/validate-configs.sh

## Purpose
A Bash script that validates the repository's proxy config snippets (nginx and Caddy) by running each tool's own checker inside the container images the repository pins. Image version bumps and snippets the new version rejects therefore can't land separately. Run it with `bash docker/proxy/validate-configs.sh`. It needs a container engine (`docker`, or the podman shim).

## Key elements
- `image_in file repository`: a `sed`-based helper that returns the first `image:` entry in a compose file whose repository matches. It accepts an optional `docker.io/` prefix and returns the `repo:tag` part.
- nginx image lookup: reads the pinned image from the `FROM docker.io/library/nginx:... AS docs` line in `docker/Dockerfile`.
- Caddy image lookup: calls `image_in compose.override.yaml 'library/caddy'`.
- nginx check: writes a temporary minimal `nginx.conf` (`events {}`, `http { server { listen 8080; include /snippets/media.nginx.conf; } }`). It mounts `docker/proxy/media.nginx.conf` and that config read-only into the nginx image and runs `nginx -t`.
- Caddy media snippet check: copies `docker/proxy/media.Caddyfile` into a temp dir. It generates a `Caddyfile` there with `:8080 { import media.Caddyfile; reverse_proxy 127.0.0.1:3000 }`, then runs `caddy validate --adapter caddyfile` in the Caddy image.
- Caddy dev edge check: validates `docker/proxy/edge.dev.Caddyfile` with the same Caddy image.
- Prints a `== ... (image)` header before each check and `validate-configs: all configs accepted` at the end.

## Relationships
It has no graph neighbors, so it has no tracked dependencies on other files in the graph. At runtime it reads several files by path (the Dockerfile, a compose file, and the proxy config snippets), but these are not dependency-graph links.

## Notes
- The script `cd`s to the repository root (two levels above its own directory), so it can be run from any working directory.
- It runs under `set -euo pipefail`. It exits 1 with a message if no nginx or Caddy image can be found.
- The media snippets are fragments, so each is checked inside a minimal wrapper config. The nginx snippet's upstream is a literal address, so `nginx -t` resolves no names.
- The `import media.Caddyfile` line resolves relative to the importing file, so the snippet and the generated `Caddyfile` must share a directory.
- The `EXIT` trap is set a second time after the Caddy temp dir is created. It removes both the nginx temp file and the Caddy temp dir.
- The checkers' stdout is discarded (`>/dev/null`). Their stderr still shows on failure.
