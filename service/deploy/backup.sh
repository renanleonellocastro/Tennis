#!/usr/bin/env bash
# Daily backup of the stats service: a consistent copy of the SQLite database, sent by restic to Cloudflare R2.
# Runs on the VM from the systemd timer beside this file. restic reads RESTIC_REPOSITORY, RESTIC_PASSWORD,
# AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY from /etc/tennis-stats/backup.env.
set -euo pipefail

readonly COMPOSE_FILE=/opt/tennis/service/deploy/compose.yaml
readonly STAGING=/var/backups/tennis-stats
readonly KEEP_DAYS=32

copy_database() {
  install -d -m 700 "$STAGING"
  rm -f "$STAGING/tennis-stats.sqlite"
  docker compose -f "$COMPOSE_FILE" exec -T app node service/src/cli/backup.js /data/backup.sqlite
  docker compose -f "$COMPOSE_FILE" cp app:/data/backup.sqlite "$STAGING/tennis-stats.sqlite"
  docker compose -f "$COMPOSE_FILE" exec -T app rm -f /data/backup.sqlite
}

send_to_r2() {
  restic backup --tag tennis-stats "$STAGING/tennis-stats.sqlite"
  restic forget --tag tennis-stats --keep-within "${KEEP_DAYS}d" --prune
}

copy_database
send_to_r2
