---
source: docker/mongo-entrypoint.sh
generated_at: 2026-12-15T05:51:07.096192+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/mongo-entrypoint.sh

## Purpose
A wrapper entrypoint for the MongoDB container. On boot it makes sure the replica-set keyFile and the wire-TLS certificates exist, with the right ownership, before `mongod` reads them. It then hands off to the official image's own entrypoint (`docker-entrypoint.sh`, provided by the image). It replaces an earlier one-shot sibling service. podman-compose 1.6/libpod refuses to start services that transitively depend on an already-exited container, and that broke every service two levels below it.

## Key elements
- **keyFile generation**: if `/keyfile-dir/mongo-keyfile` is missing or empty, it writes `openssl rand -base64 756` to it, then sets mode `400` and owner `999:999`.
- **TLS bootstrap** (runs only while `/keyfile-dir/mongo-server.pem` is empty or absent):
  - Mints a self-signed root CA (RSA 4096, 3650 days, `CN=boilerplate-mongo-ca`, unencrypted key). It writes `mongo-ca.key`, `mongo-ca.crt` and `mongo-ca.srl` under `/keyfile-dir`.
  - Creates a server key and CSR (`CN=database`) with `subjectAltName=DNS:database,DNS:localhost,IP:127.0.0.1`.
  - Signs the server cert with the CA, using temp files in `/tmp`.
  - Concatenates key then cert into `mongo-server.pem`, the single-file format `--tlsCertificateKeyFile` expects, and deletes the temp files.
  - Sets `chmod 400` and `chown 999:999` on the PEM and the CA key.
- **CA publication**: on every boot it creates `/ca-dir`, copies the CA cert to `/ca-dir/mongo-ca.crt`, and sets `chmod 444` on both copies.
- **Handoff**: `exec docker-entrypoint.sh "$@"`, which runs the image's own entrypoint.

## Relationships
No graph neighbors. Comments in the script refer to these external pieces by convention:
- The `database` service: this script is its entrypoint wrapper. Its `mongod` command is expected to use `--tlsCertificateKeyFile` on the server PEM, `--tlsCAFile` on the CA cert, and `--tlsAllowConnectionsWithoutCertificates`.
- `NODE_DB_URI` (`tlsCAFile`), the healthcheck, `mongo-rs-init` and the backup dump command: these clients verify the server against the CA cert.
- `app`, `cron`, `setup` and `mongo-rs-init`: they get only the CA cert, through the shared `/ca-dir` volume (`mongo-ca-dir`). They never mount `/keyfile-dir`.

## Notes
- It runs as root so it can `chown` to uid/gid 999 (the image's `mongodb` user). The image's entrypoint later drops privileges to that user with `gosu`.
- Only the client verifies the server. Mutual TLS is deliberately not required.
- To use a real CA-issued certificate, place the cert and key concatenated at `mongo-server.pem` and the CA's public cert at `mongo-ca.crt` before first boot. The TLS block is skipped if the server PEM already exists.
- Generation is first-boot-only and idempotent. The `/ca-dir` copy is refreshed every boot, so it recovers if that volume is recreated on its own.
- It uses `set -euo pipefail`, and the TLS block relies on bash process substitution (`<(echo ...)`).
