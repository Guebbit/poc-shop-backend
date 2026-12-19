---
source: docker/backup/drill.sh
source_sha256: d09acf7b9c47ccd4ea3b812dc13a852604cfee3fe7b8d363d1a62847fa81a2f4
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T10:23:23.353526+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/backup/drill.sh

## Purpose
End-to-end proof that the backup system works, using plain `docker run` (no compose, no published host ports). It starts a real replica-set Mongo, a real Garage media bucket, and optionally Postgres and an rclone append-only server. It then backs them up with the backup image, restores them into throwaway instances, and checks the results. It removes everything it created when it finishes. It runs as `npm run backup:drill` and in the CI `backup-drill` job. Documentation is at `docs/operate/backups.md#the-restore-drill`.

## Key elements
- **Config block**: derives the pinned `MEDIA_IMAGE` (Garage), `MONGO_IMAGE`, `POSTGRES_IMAGE` and `RCLONE_IMAGE` by `sed`-parsing the compose files. `IMAGE` (`BACKUP_DRILL_IMAGE`) and `GATUS_IMAGE` (`BACKUP_DRILL_GATUS_IMAGE`) can be overridden from the environment.
- **`step` / `die`**: print a heading, or fail the drill with `BACKUP DRILL FAILED: …`.
- **`cleanup` (EXIT trap)**: removes containers and volumes labelled `$ID`, removes the network, removes the image only if the drill built it, and deletes the temp dir. It prints `BACKUP DRILL PASSED` only if the exit code is 0 and `PASS=1`. `BACKUP_DRILL_KEEP` skips cleanup.
- **`run` / `volume`**: wrap `docker run` and `docker volume create` with the `$ID` label and `crew=boilerplate`.
- **`backup_image <script> [args]`**: runs one script from the backup image once, the way the `backup` service does. It uses a non-root user, a read-only root filesystem, all capabilities dropped, secrets mounted read-only, and the cache, repo and media-mirror volumes. `EXTRA` adds flags and `BACKUP_REPOSITORY` overrides the repo path.
- **`raw_size` / `data_blobs`**: read restic's raw stored bytes and data-blob count, to measure deduplication.
- **`snapshots_tagged <tag>`**: counts restic snapshots with a given tag.
- **`mongosh_root`**: runs a root-credentialed mongosh command over TLS inside the database container.
- **`wait_for_garage`**: polls the Garage CLI until it answers, for up to 60 seconds.
- **Visible flow**:
  1. Build the backup image from the backup Dockerfile.
  2. Generate random secrets and a drill-token heartbeat secret.
  3. Create an `--internal` network and volumes.
  4. Start Mongo with the keyFile, TLS and `--replSet rs0`, then initialise the replica set.
  5. Start Garage with its mounted config.
  6. Seed three collections of 4000 documents each, plus a 2 MB random JPEG uploaded over S3 with rclone under `images/`.
  7. Run `backup-job` and record raw size and blob count.
  8. Assert that no Zammad snapshot (`helpdesk-db` tag) exists while Zammad's Postgres is absent.
  9. Insert 100 users and run `backup-job` twice more, comparing sizes and blobs to check deduplication.

## Relationships
No graph neighbors are listed, so no dependency-graph relationships are recorded for this file.

## Notes
- The script has `set -euo pipefail` and always `cd`s to the repo root.
- Everything is named `boilerplate-bdrill<pid>-*`. This makes leftovers traceable and lets cleanup find them by label.
- Secret files are made `0644` and the temp dirs `0755`, so the non-root container user (1000:1000) can read them.
- Zammad is backed up only when its Postgres is present (`BACKUP_HELPDESK=auto`). The drill first checks that it is skipped cleanly.
- The header describes later stages: restore into a throwaway Mongo, a damaged repository, Zammad Postgres backup and restore, and the append-only rclone server kit. The visible part of the file does not show their implementation.
