---
source: docker/mongo-entrypoint.sh
generated_at: 2026-12-14T09:51:34.968952+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/mongo-entrypoint.sh

## Purpose
A wrapper entrypoint for the MongoDB container. On first boot it generates the replica-set keyFile and a self-signed TLS CA plus server certificate, sets their ownership, and publishes the CA cert to a shared volume. It then hands off to the official image's own entrypoint (`docker-entrypoint.sh`, provided by that image). It replaces an earlier one-shot sibling service, which podman-compose 1.6/libpod could not handle: it refuses to start anything that transitively requires an already-exited container.

## Key elements
- **KeyFile generation**: if `/keyfile-dir/mongo-keyfile` is missing or empty, it writes `openssl rand -base64 756` output, then sets mode `400` and owner `999:999`, the image's `mongodb` uid/gid.
- **TLS bootstrap**: runs only while `/keyfile-dir/mongo-server.pem` is absent.
  - Mints a self-signed 4096-bit RSA root CA (`CN=boilerplate-mongo-ca`, 10 years, unencrypted key via `-nodes`).
  - Creates a server key and CSR (`CN=database`) with SAN `DNS:database, DNS:localhost, IP:127.0.0.1`, then signs it with the CA (10 years).
  - Concatenates key and cert into one `mongo-server.pem` (the format `--tlsCertificateKeyFile` expects), and deletes the temporary files in `/tmp`.
  - Sets `400` and `999:999` on the server PEM and the CA key.
- **CA distribution**: on every boot it creates `/ca-dir`, copies `mongo-ca.crt` to `/ca-dir/mongo-ca.crt`, and sets `444` on both copies.
- **Handoff**: `exec docker-entrypoint.sh "$@"` (the image's own entrypoint).

## Relationships
No dependency-graph neighbors. By its comments, it interacts with these external pieces:
- The production compose `mongod` command reads the server PEM (`--tlsCertificateKeyFile`) and the CA cert (`--tlsCAFile`), with `--tlsAllowConnectionsWithoutCertificates`.
- Clients verify the server using the CA cert: `NODE_DB_URI`'s `tlsCAFile`, the healthcheck, `mongo-rs-init`, and the backup dump command.
- The `app`, `cron`, `setup` and `mongo-rs-init` containers get only the CA cert, through the `/ca-dir` volume (`mongo-ca-dir`).

## Notes
- It must run as root. `chown` to uid 999 needs that, and the image's entrypoint later drops to the `mongodb` user with `gosu`.
- Generation is first-boot only and idempotent. The keyFile and TLS blocks are each guarded by a "file exists and is non-empty" check.
- To use a real CA-issued certificate, place the cert-then-key PEM at `/keyfile-dir/mongo-server.pem` and the CA cert at `/keyfile-dir/mongo-ca.crt` before first boot.
- Only the client side verifies the server. The deployment deliberately does not use mTLS.
- The CA cert is recopied on every boot, which covers a `/ca-dir` volume recreated without `/keyfile-dir`.
- The CA private key stays in `/keyfile-dir` and is never copied to the shared volume.
