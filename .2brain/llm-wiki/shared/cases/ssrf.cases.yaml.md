---
source: shared/cases/ssrf.cases.yaml
source_sha256: 3c7d74881e7e379d4855565a039196e48baaa26187c3f458b483669cea460b3a
context_sha256: 5f8dd0e1b5d4323bef1adf590601f0b0c9b496d8265ee477649c54e551800de9
generated_at: 2026-12-14T10:36:26.128695+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/ssrf.cases.yaml

## Purpose
A declarative, language-neutral test-case table for the outbound-call (SSRF) policy: what a server-side request may reach. The policy is https only, port 443 unless the operator allows more, and an address allowlist that admits only ordinary public unicast space, so special-purpose ranges are refused without being enumerated. All cases use literal IPs, so none needs DNS.

## Key elements
The file holds one top-level `cases:` list. Each entry has `name`, `kind`, and `expect`.

- **`kind: address`**: carries an `address` field (a resolved or literal IP). `expect` is `allowed` or `refused`.
  - Allowed: public IPv4 (`93.184.216.34`, `8.8.8.8`) and IPv6 (`2606:4700:4700::1111`, `2001:4860:4860::8888`).
  - Boundary: `172.32.0.1` is allowed, just past 172.16/12.
  - Refused IPv4: loopback (including `127.255.255.254`), unspecified, 10/8, 172.16/12, 192.168/16, link-local (including the metadata address `169.254.169.254`), CGNAT, multicast, broadcast, documentation, benchmarking, and class E.
  - Refused IPv6: loopback, unspecified, link-local, unique-local (fc00/fd00), multicast, site-local `fec0::`, documentation `2001:db8::`, IPv4-compatible, NAT64, 6to4, and Teredo.
  - IPv4-mapped IPv6 is judged as the wrapped IPv4: `::ffff:8.8.8.8` is allowed, while `::ffff:127.0.0.1` and `::ffff:10.0.0.1` are refused.
- **`kind: url`**: carries a `url` field. `expect` is `allowed` or a refusal reason: `invalid-url`, `insecure-scheme`, `credentials-in-url`, `unsafe-port`, or `unsafe-address`.
  - Allowed: public https URLs, an explicit `:443`, and a public IPv6 literal.
  - `insecure-scheme`: `http://` and `ftp://`.
  - `credentials-in-url`: `user:pass@` and a username alone.
  - `invalid-url`: `not a url`.
  - `unsafe-port`: port 22.
  - `unsafe-address`: private and loopback literals.
  - Alternate IPv4 spellings are normalised first, per the WHATWG URL standard, then judged as the dotted address. The decimal `2130706433`, hex `0x7f000001`, octal `0177.0.0.1`, and short `127.1` all resolve to loopback and are refused.
  - Percent-encoded hosts are decoded once. `127%2E0%2E0%2E1` and `%31%32%37.0.0.1` are refused, and `%39%33.184.216.34` is allowed.
  - Double-encoded (`%252E`) and encoded-slash (`%2F`) hosts are `invalid-url`.
  - Full-width digits are normalised: `９３.１８４.２１６.３４` is allowed and `１２７.0.0.1` is `unsafe-address`.
  - A full-width at-sign (`＠`) in the host is not treated as credentials and is `invalid-url`.

## Relationships
`shared/cases/security-headers.cases.yaml` sits beside it in `shared/cases/`. It is a sibling case table for a different security area. Nothing in this file references it.

## Notes
- The expected values are the contract. Any implementation that consumes this file must reproduce the refusal reasons exactly, not just allow or deny.
- Per the file's own header, the address rule is an allowlist: a new special-purpose range is refused by default without needing a case to be listed.
- Loader and runner code are not part of this file, so how cases are executed is not visible here.
