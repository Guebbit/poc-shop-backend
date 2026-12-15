---
source: src/modules/account/scripts/refresh-breached-passwords.ts
source_sha256: b267f15b2c94589af49b3392f683e0f7311246c3c56d81e68c7e983a15668c1c
context_sha256: b6fa11d66bbe741314cf52052d9f3e06a98f1ff48f47fe4d405c30bf1313af04
generated_at: 2026-12-14T11:35:36.523340+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/scripts/refresh-breached-passwords.ts

## Purpose
A hand-run CLI script (`npm run tool -- refresh:breached-passwords`) that rebuilds the bundled breached-password list. It downloads the SecLists `Pwdb_top-10000000` corpus, keeps the first 20,000 distinct lines whose length fits `PasswordNew`'s `minLength`/`maxLength` from the bundled `openapi.yaml`, and writes them sorted to `src/modules/account/rules.breached-passwords.txt`. Re-run it when those length bounds change. It is never scheduled.

## Key elements
- `SOURCE_COMMIT` / `SOURCE_URL`: pin the corpus to a SecLists commit SHA, so the bytes behind the URL cannot change.
- `SOURCE_SHA256`: the expected digest of the corpus. It must be recomputed when the commit is bumped.
- `OUTPUT_PATH`: the committed list file, `src/modules/account/rules.breached-passwords.txt`.
- `ROOT_CONTRACT_PATH`: the generated, gitignored root `openapi.yaml`.
- `LIST_LIMIT`: 20,000, the cap on distinct passwords kept.
- `passwordBoundsFromContract()`: parses `openapi.yaml` and returns `{ min, max }` from `components.schemas.PasswordNew`. It throws `TypeError` if either bound is missing or not a number, with no fallback.
- `downloadCorpus()`: fetches the corpus and throws on a non-OK response. It checks the SHA-256 with `assertCorpusDigest`, decodes strictly as UTF-8 (`fatal: true`), splits on `\n` and strips only a trailing `\r`.
- `main()`: reads the bounds, downloads the corpus, and filters it. It counts length in code points and keeps distinct lines until `LIST_LIMIT` is reached. It then writes the sorted list joined by `\n` with a trailing newline, and logs the lines read, the number kept and the output path.
- The last line calls `runScript(undefined, main, () => Promise.resolve())`.

## Relationships
- `scripts/run-script.ts`: `runScript` runs `main`. The first argument is `undefined`, so the script takes no part in job-health or metric tracking and is not a `docker/crontab` job.
- `src/infrastructure/config/dotenv.ts`: imported for its side effect of loading environment config.
- `src/infrastructure/adapters/logger.ts`: the `logger` export reports download start and completion.
- `src/modules/account/scripts/corpus-digest.ts`: provides `assertCorpusDigest(bytes, SOURCE_SHA256, SOURCE_URL)`, which verifies the download before any filtering.
- The PHP backend's `RefreshBreachedPasswords` command is a twin outside the graph. It reads the corpus the same way and must produce identical bytes.

## Notes
- There is no composition filter. Only length is checked, and the limit bounds the list size.
- Length is counted in code points (`[...line]`), not UTF-16 units or grapheme clusters, to match the contract and the PHP twin's `mb_strlen`.
- Other trailing whitespace is kept as part of a password. Only a trailing `\r` is stripped.
- Bumping `SOURCE_COMMIT` requires recomputing `SOURCE_SHA256` with `curl -sL <url> | sha256sum`.
- The script needs the generated `openapi.yaml` to exist.
- Documented further in `docs/understand/defences/authentication.md#guessing-the-credential`.
