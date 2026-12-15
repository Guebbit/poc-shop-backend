---
source: scenarios/tools/generate-webhook-sink-tls.ts
source_sha256: e31be0b09f1aacfbff0c27a40099a4fa654cf5898bc7de2d877738f5bbbb8ab5
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T10:10:52.422887+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/tools/generate-webhook-sink-tls.ts

## Purpose
Authoring-time script (`npm run tool -- scenario:tls`) that regenerates the demo webhook sink's TLS fixtures: a test CA, plus a leaf certificate and key signed by it. The output is committed under `scenarios/support/tls/`, so normal runs never need `openssl`. It exists to remake the fixtures when their ten-year validity runs out.

## Key elements
- `TLS_DIRECTORY`: destination, `../support/tls` relative to the script.
- `VALIDITY_DAYS`: `'3650'`, shared by the CA and the leaf.
- `LEAF_ALT_NAMES`: SANs for the leaf: `IP:127.0.0.1`, `DNS:localhost`, `DNS:webhook-tester-tls`.
- `CA_CONFIG`: openssl config for a self-signed root. It is `CA:TRUE` with `pathlen:0`, has `keyCertSign` and `cRLSign` usage, and is name-constrained (critical) to `127.0.0.0/8`, `localhost` and `webhook-tester-tls`.
- `LEAF_CONFIG`: leaf request and `v3_leaf` extensions (`CA:FALSE`, `digitalSignature`, `serverAuth`, SANs, CN `127.0.0.1`).
- `openssl(directory, argv)`: runs the `openssl` CLI with `execFileSync` in the given directory, with inherited stdio. It throws on a non-zero exit.
- `remake()`: the main routine. In a temp scratch directory it:
  1. writes the two configs;
  2. generates an ECDSA P-256 CA key;
  3. self-signs the CA certificate;
  4. generates a P-256 leaf key and a CSR;
  5. signs the leaf with the CA;
  6. runs `openssl verify` against `127.0.0.1`;
  7. copies out three files.
- The three outputs are `webhook-sink-ca.pem`, `webhook-sink-cert.pem` and `webhook-sink-key.pem`.
- The script calls `remake()` at module load and logs the target directory.

## Relationships
No dependency-graph neighbors. It uses only Node built-ins (`child_process`, `fs`, `os`, `path`) and the external `openssl` binary. Its header comment also notes that the frontend's Cypress sink serves the same cert/key pair, so `npm run sync:frontend` should be run after remaking.

## Notes
- The CA private key exists only in the scratch directory. A `finally` block deletes that directory, so no further certificates can be minted under this CA.
- The leaf private key is committed on purpose. The name constraints mean a trusted copy of the CA cannot vouch for a real host.
- `verify` runs before anything is copied, so a failed chain or IP check aborts without touching the committed files.
- `openssl` is required because `node:crypto` cannot build X.509 certificates.
- Running the file executes it immediately. There is no export or CLI argument handling.
