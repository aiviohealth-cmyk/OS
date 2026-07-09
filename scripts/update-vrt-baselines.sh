#!/usr/bin/env bash
# VRT Baseline Update — run against staging after board approval.
#
# Triggers the GitHub Actions workflow that updates snapshots automatically
# and opens a PR to develop. Prefer the workflow over running locally.
#
# Usage:
#   ./scripts/update-vrt-baselines.sh              # all specs
#   ./scripts/update-vrt-baselines.sh login.spec.ts # single spec
#
# Board-approved trigger:
#   Board posts explicit approval comment on the active staging issue OR
#   CEO creates a Paperclip issue "VRT-Baselines aktualisieren" → FrontendEngineer.
#   FrontendEngineer runs this script, commits, opens PR, CTO merges immediately (P0).

set -euo pipefail

ROUTES="${1:-}"

# ── Option A (preferred): trigger GitHub Actions workflow ────────────────────
# Requires GITHUB_TOKEN in env. The workflow checks out develop, runs playwright
# against staging, and creates a PR automatically.
if [ -n "${GITHUB_TOKEN:-}" ]; then
  echo "→ Triggering update-vrt-baselines workflow via GitHub Actions..."
  PAYLOAD="{\"ref\":\"develop\""
  if [ -n "$ROUTES" ]; then
    PAYLOAD="${PAYLOAD},\"inputs\":{\"routes\":\"${ROUTES}\"}"
  else
    PAYLOAD="${PAYLOAD},\"inputs\":{\"routes\":\"\"}"
  fi
  PAYLOAD="${PAYLOAD}}"

  curl -s -X POST \
    -H "Authorization: Bearer $GITHUB_TOKEN" \
    -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repositories/1221889692/actions/workflows/update-vrt-baselines.yml/dispatches" \
    -d "$PAYLOAD"
  echo "✓ Workflow dispatched. Monitor: https://github.com/Aivio-health/platform/actions"
  exit 0
fi

# ── Option B (local): run playwright directly against staging ─────────────────
# Requires: playwright browsers installed, access to staging.orai.care.
echo "→ Running playwright update-snapshots locally against staging..."
cd "$(git rev-parse --show-toplevel)/apps/web"

CMD="pnpm exec playwright test \
  --config=playwright-visual.config.ts \
  --project=chromium \
  --update-snapshots=all"

if [ -n "$ROUTES" ]; then
  CMD="$CMD $ROUTES"
fi

PLAYWRIGHT_BASE_URL=https://staging.orai.care \
NEXT_PUBLIC_API_URL=https://staging.orai.care/api \
eval "$CMD"

echo ""
echo "✓ Snapshots updated. Review diffs with: pnpm exec playwright show-report"
echo "→ Commit the updated snapshots and open a PR to develop."
echo "   CTO merges this PR immediately — highest priority, no review wait."
