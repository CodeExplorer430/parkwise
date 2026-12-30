#!/usr/bin/env bash
set -euo pipefail

# Render injects dynamic PORT (e.g. 10000); local Docker Compose defaults to 80.
LISTEN_PORT="${PORT:-80}"

if ! [[ "$LISTEN_PORT" =~ ^[0-9]+$ ]]; then
  echo "Invalid PORT value: $LISTEN_PORT" >&2
  exit 1
fi

printf 'Listen %s\n' "$LISTEN_PORT" > /etc/apache2/ports.conf
sed -ri "s/<VirtualHost \*:[0-9]+>/<VirtualHost *:${LISTEN_PORT}>/g" /etc/apache2/sites-available/000-default.conf

exec apache2-foreground
