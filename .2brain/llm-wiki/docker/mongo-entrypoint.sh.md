---
source: docker/mongo-entrypoint.sh
generated_at: 2026-12-19T10:26:15.298949+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/mongo-entrypoint.sh

## Purpose
A wrapper entrypoint for the MongoDB container. Before delegating to the official image's own entrypoint, it makes sure the replica set keyFile and the wire-TLS certificates exist with the right ownership. It runs as root, so it can `chown` files to the `mongodb` user (uid/gid 999). The image's entrypoint then drops to that user with `gosu` to run `mongod`.

It replaces an earlier one-shot sibling service. podman-compose 1.6/libpod refuses to start anything that transitively requires an already-exited container, which broke services two levels down.

## Key elements
- **keyFile bootstrap**: if `/keyfile-dir/mongo-keyfile` is missing or empty, it generates it with `openssl rand -base64 756`, then sets mode `400` and owner `999:999`.
- **TLS bootstrap**: this runs only while `/keyfile-dir/mongo-server.pem` is missing or empty.
  - It mints a self-signed root CA (RSA 4096, 3650 days, `CN=boilerplate-mongo-ca`) with an unencrypted key (`-nodes`).
  - It creates a server key and CSR (`CN=database`) and signs it with the CA. The SAN is `DNS:database,DNS:localhost,IP:127.0.0.1`.
  - It concatenates the server key and cert into a single PEM file, the format `--tlsCertificateKeyFile` expects. It deletes the temporary files in `/tmp`.
  - It sets `400` and `999:999` on the server PEM and the CA key.
- **Shared CA copy**: on every boot it runs `mkdir -p /ca-dir`, copies the CA cert to `/ca-dir/mongo-ca.crt`, and sets `444` on both copies.
- **Hand-off**: `exec docker-entrypoint.sh "$@"` passes the container command (the `mongod` invocation) to the official image's entrypoint, which is provided by the base image and is not part of this repository.

## Relationships
No graph neighbors. The script does not depend on or import any other file in the graph. Its comments describe how it fits into the deployment:
- The compose production configuration's `mongod` command reads the server PEM (`--tlsCertificateKeyFile`) and the CA cert (`--tlsCAFile`), and uses `--tlsAllowConnectionsWithoutCertificates`.
- The `/keyfile-dir` volume holds the keyFile, CA key and cert, serial file and server PEM. The `/ca-dir` volume holds only the public CA cert.
- `app`, `cron`, `setup` and `mongo-rs-init` use the shared CA cert, for example through `NODE_DB_URI`'s `tlsCAFile`, to verify the server. The healthcheck and `mongodump` invocations also point at the CA cert.

## Notes
- Only clients verify the server. Mutual TLS is deliberately not used.
- To use a real CA-issued certificate, place the cert and key concatenated at the server PEM path, and the CA's public cert at the CA cert path, before first boot. The TLS block is skipped once the server PEM exists.
- The CA key and keyFile are unencrypted, because no human is present at boot to enter a passphrase.
- The keyFile and TLS blocks are first-boot-only. The CA cert copy to `/ca-dir` is re-run on every boot, so a recreated `/ca-dir` volume is repopulated.
- The script uses `set -euo pipefail` and bash process substitution (`-extfile <(...)`), so it needs bash.
