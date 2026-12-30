#!/usr/bin/env bash
set -euo pipefail

# Enforces v4.0 source file modularity policy:
# - Handwritten first-party source files in src/, backend/, scripts/ must be <= 500 physical lines.
# - Files > 400 physical lines emit a warning.
# - Documented exceptions: src/components/ui/* (generated shadcn/ui), *.sql (declarative schemas), legacy/*.

MAX_LINES=500
WARN_LINES=400
violations=0
warnings=0

while IFS= read -r -d '' file; do
  lines=$(wc -l < "$file")
  if [ "$lines" -gt "$MAX_LINES" ]; then
    echo "[FAIL] $file has $lines lines (ceiling: $MAX_LINES)" >&2
    violations=$((violations + 1))
  elif [ "$lines" -gt "$WARN_LINES" ]; then
    echo "[WARN] $file has $lines lines (warning threshold: $WARN_LINES)" >&2
    warnings=$((warnings + 1))
  fi
done < <(
  find src backend scripts \
    -type f \
    \( -name '*.ts' -o -name '*.tsx' -o -name '*.php' -o -name '*.sh' \) \
    -not -path 'src/components/ui/*' \
    -print0
)

echo "File size check complete: ${violations} ceiling violations, ${warnings} threshold warnings (ceiling=${MAX_LINES}, warn=${WARN_LINES})."
if [ "$violations" -gt 0 ]; then
  exit 1
fi
