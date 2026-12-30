#!/usr/bin/env bash
set -euo pipefail

# ParkWise Render Free-Tier Keepalive Ping Script
# Usage:
#   bash scripts/render-keepalive.sh https://parkwise-api-cyd2.onrender.com/api/health.php
#   RENDER_HEALTH_URL=https://parkwise-api-cyd2.onrender.com/api/health.php bash scripts/render-keepalive.sh

HEALTH_URL="${1:-${RENDER_HEALTH_URL:-}}"
if [[ -z "$HEALTH_URL" ]]; then
  echo "Usage: $0 <health-url> (or set RENDER_HEALTH_URL)" >&2
  exit 2
fi

MAX_ATTEMPTS="${KEEPALIVE_RETRIES:-2}"
TIMEOUT_SEC="${KEEPALIVE_TIMEOUT:-35}"

for attempt in $(seq 1 "$MAX_ATTEMPTS"); do
  START_MS="$(date +%s%3N)"
  HTTP_BODY="$(mktemp)"
  HTTP_CODE="$(curl -sS --max-time "$TIMEOUT_SEC" -o "$HTTP_BODY" -w "%{http_code}" "$HEALTH_URL" || echo "000")"
  END_MS="$(date +%s%3N)"
  LATENCY_MS=$((END_MS - START_MS))

  if [[ "$HTTP_CODE" == "200" ]] && grep -q '"status":"ok"' "$HTTP_BODY"; then
    echo "[OK] $(date -u +%FT%TZ) HTTP $HTTP_CODE (${LATENCY_MS}ms) -> $HEALTH_URL"
    rm -f "$HTTP_BODY"
    exit 0
  fi

  echo "[WARN] Attempt $attempt/$MAX_ATTEMPTS failed: HTTP $HTTP_CODE (${LATENCY_MS}ms)" >&2
  rm -f "$HTTP_BODY"
  if [[ "$attempt" -lt "$MAX_ATTEMPTS" ]]; then
    sleep 5
  fi
done

echo "[FAIL] Health check did not return 200 ok for $HEALTH_URL" >&2
exit 1
