---
source: docker/mongo-entrypoint.sh
<<<<<<< HEAD
generated_at: 2026-12-15T05:51:07.096192+00:00
=======
generated_at: 2026-12-19T05:58:06.964022+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# docker/mongo-entrypoint.sh

## Purpose
<<<<<<< HEAD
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
=======
A wrapper entrypoint for the MongoDB container. Before handing off to the official image's own `docker-entrypoint.sh` (part of the base image, not this repository), it makes sure the replica-set keyFile and the wire-TLS certificates exist with the right ownership (uid/gid 999, the `mongodb` user). It runs as root, which `chown` to another uid requires. The official entrypoint then drops privileges with `gosu`. It replaced an earlier one-shot sibling service. podman-compose 1.6/libpod refuses to start anything that transitively requires an already-exited container, and that broke services two levels below it.

## Key elements
- **keyFile generation**: if `/keyfile-dir/mongo-keyfile` is missing or empty, it writes `openssl rand -base64 756` to it, then sets mode `400` and owner `999:999`.
- **TLS bootstrap** (runs only while `/keyfile-dir/mongo-server.pem` is missing or empty):
  - Mints a self-signed root CA (RSA 4096, 3650 days, `CN=boilerplate-mongo-ca`, unencrypted key) as `mongo-ca.key` and `mongo-ca.crt`.
  - Generates a server key and CSR (`CN=database`) and signs it with the CA. Serials go to `mongo-ca.srl`.
  - SAN is `DNS:database, DNS:localhost, IP:127.0.0.1`.
  - Concatenates the key and cert into `mongo-server.pem`, the single-file format `--tlsCertificateKeyFile` expects. It deletes the temp files from `/tmp`.
  - Sets `chmod 400` and `chown 999:999` on the PEM and the CA key.
- **CA distribution**: on every boot it creates `/ca-dir` and copies the CA cert (not the key) to `/ca-dir/mongo-ca.crt`. It sets mode `444` on both copies.
- **Handoff**: `exec docker-entrypoint.sh "$@"`, the image's stock entrypoint.

## Relationships
No graph neighbors. The script's comments refer to these things outside the dependency graph:
- The compose `mongod` command uses the server PEM as `--tlsCertificateKeyFile` and the CA cert as `--tlsCAFile`. It also passes `--tlsAllowConnectionsWithoutCertificates`.
- Clients verify the server against the CA cert: `NODE_DB_URI`'s `tlsCAFile`, the healthcheck, `mongo-rs-init`, and the backup dump command.
- The `app`, `cron`, `setup` and `mongo-rs-init` containers get only the shared `/ca-dir` volume, not `/keyfile-dir`.

## Notes
- Only the client verifies the server. Client certificates are not required (no mTLS).
- To use a CA-issued certificate, place the cert-then-key PEM at `$SERVER_PEM` and the CA public cert at `$CA_CERT` before first boot. The generation block is skipped when the PEM already exists.
- The keyFile and TLS blocks each check their own output file. The keyFile is created independently of the TLS material.
- The `/ca-dir` copy is redone on every boot. This covers a `/ca-dir` volume recreated without `/keyfile-dir`.
- The CA key is unencrypted because no one is present at boot to enter a passphrase.
- The script uses `set -euo pipefail`, so any failing step aborts startup.
>>>>>>> core
