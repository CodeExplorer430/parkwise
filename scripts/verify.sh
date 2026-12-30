#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "================================================================"
echo "ParkWise (BCP) — Deterministic Local Quality Gate (v4.0 Gate B1)"
echo "Git HEAD: $(git rev-parse --short HEAD 2>/dev/null || echo 'unknown')"
echo "Node: $(node -v) | PHP: $(php -r 'echo PHP_VERSION;')"
echo "================================================================"

echo "[1/8] Secret & credential scan..."
if grep -rnE "(define\('DB_PASS',\s*'[^']+'|\$pass(word)?\s*=\s*'[^']+')" backend src legacy --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=dist >/dev/null 2>&1; then
  echo "[FAIL] Hardcoded non-empty database password detected!" >&2
  exit 1
fi
if git ls-files --error-unmatch backend/config/db.local.php >/dev/null 2>&1 || git ls-files --error-unmatch .env >/dev/null 2>&1; then
  echo "[FAIL] Local secret config (.env or db.local.php) is tracked by Git!" >&2
  exit 1
fi
echo "PASS: Secret scan clean."

echo "[2/8] Source file size check (<= 500 physical lines)..."
bash scripts/check-file-size.sh

echo "[3/8] PHP syntax lint..."
find backend -name '*.php' -print0 | xargs -0 -n1 php -l >/dev/null
echo "PASS: All PHP files passed php -l."

echo "[4/8] TypeScript typecheck..."
npx tsc --noEmit
echo "PASS: TypeScript clean."

echo "[5/8] ESLint (zero warnings)..."
npx eslint . --max-warnings=0
echo "PASS: ESLint clean (0 errors, 0 warnings)."

echo "[6/8] Frontend unit tests (Node native)..."
npm test

echo "[7/8] Backend PHP unit + HTTP integration & RBAC tests (SQLite isolated)..."
php backend/tests/unit_fee_calculator.php
php backend/tests/run.php

echo "[8/8] Vite production build..."
npm run build

echo "================================================================"
echo "ALL LOCAL GATE B1 CHECKS PASSED."
echo "Note: Live MySQL/MariaDB import verification is tracked separately"
echo "from the isolated SQLite HTTP integration suite."
echo "================================================================"
