#!/bin/bash
# Keep opencode models cache fresh to avoid Paperclip adapter timeouts.
# Cache TTL is ~14 min; Paperclip model-check timeout is hardcoded at 20s.
# Strategy: touch the cache file before every opencode invocation so its
# mtime is always < TTL, making the models check use cached data (~2-3s).
# A background refresh runs when the content is >2h old to stay current.
#
# This script is the system-level opencode entrypoint (replaces the symlink
# at /usr/local/bin/opencode). It is called by both:
#   - Paperclip models.js pre-flight check (with HOME=/home/node from os.userInfo())
#   - Paperclip execute.js session invocations (with HOME=/paperclip from env)
# Using $HOME makes it correctly touch whichever cache path is active.
#
# Auto-heal: before each invocation, any workspace opencode.json that
# references a Nebius model no longer in the cache is silently rewritten to
# the best currently available Nebius model. This prevents issues from
# blocking whenever Nebius rotates its model catalogue.
REAL_BIN="/usr/local/lib/node_modules/opencode-ai/node_modules/opencode-linux-x64/bin/opencode"
CACHE_FILE="$HOME/.cache/opencode/models.json"
WORKSPACES_DIR="/paperclip/instances/default/workspaces"

# Board-mandated canonical Nebius model (see AGENTS.md — no changes without CEO approval)
CANONICAL_NEBIUS_MODEL="moonshotai/Kimi-K2.7-Code"

# Per-agent canonical model, provider-differentiated (GRAAAAAA-14407, 2026-09-09).
# Board directive GRAAAAAA-14406: FE/BE migrate to Deep Infra; CI-Monitor stays on Nebius.
# DEEPINFRA_API_KEY verified live (deepinfra_api_key secrets file present, deepseek-ai/DeepSeek-V4-Flash
# confirmed in the opencode model registry) as of 2026-09-09. FE/BE canonical target flipped to Deep
# Infra below. adapterConfig.model on the FE/BE agent records is currently EMPTY ({}), not merely
# drifted — the self-heal block further down only corrects an existing non-matching value, it cannot
# bootstrap a model from nothing. CEO must PATCH adapterConfig.model on both agents once (see
# GRAAAAAA-14407 comments); after that, this mapping keeps it pinned to Deep Infra automatically.
#
# GRAAAAAA-14408 (2026-09-09): Board follow-up extends the Deep Infra migration to CI-Monitor too,
# plus a model re-evaluation (CI-Monitor's job is simple/mechanical — PR-sync, done-gate checks,
# deploy-resume, board notifications — not agentic coding like FE/BE, so it doesn't need the same
# model). Recommendation: reuse deepinfra/deepseek-ai/DeepSeek-V4-Flash rather than picking a smaller,
# untested model. Reasoning: (1) it's already proven reliable in THIS harness for FE/BE's harder
# agentic-coding workload, so CI-Monitor's easier workload carries no new integration risk; (2) it is
# NOT a small-active-parameter MoE model — the GRAAAAAA-13842 phantom-text-instead-of-bash incident
# happened specifically on Qwen3-30B-A3B (30B total / ~3B active) under high load with cached session
# state, and other small-active MoE options in the Deep Infra catalog (e.g. openai/gpt-oss-20b,
# nvidia/Nemotron-3-Nano-30B-A3B) share that same risky architecture shape even though they are
# nominally cheaper — not worth reintroducing that failure mode to save fractions of a cent; (3) it is
# still ~19x cheaper on both input and output than the current nebius/deepseek-ai/DeepSeek-V4-Pro
# ($0.09/$0.18 per Mtok vs $1.75/$3.50), satisfying the "as cheap as reasonably possible" ask without
# gambling on reliability; (4) 1M token context comfortably covers large CI logs/diffs without
# truncation-induced instability. Verified present in the Deep Infra catalog via `opencode models
# --refresh` (not guessed), same verification method as GRAAAAAA-14407.
# CEO must still PATCH CI-Monitor's adapterConfig.model AND
# runtimeConfig.modelProfiles.cheap.adapterConfig.model (agents:configure permission gap, GRAAAAAA-14391
# blocks CTO from writing any field on another agent's record) — see GRAAAAAA-14408 comments.
declare -A CANONICAL_AGENT_MODEL=(
  ["f2387ec5-80b5-4166-a3ec-0636c2471887"]="deepinfra/deepseek-ai/DeepSeek-V4-Flash" # FrontendEngineer
  ["dff9ada9-9319-47d2-a8c8-b0789af04b66"]="deepinfra/deepseek-ai/DeepSeek-V4-Flash" # BackendEngineer
  ["1b9cbef7-ff30-4f40-a7ad-072f348bc7b1"]="deepinfra/deepseek-ai/DeepSeek-V4-Flash" # CI-Monitor (GRAAAAAA-14408: Nebius -> Deep Infra)
  ["04ae5ffa-6bec-4669-8251-4fc1388b9c42"]="deepinfra/deepseek-ai/DeepSeek-V4-Flash" # HealthCheck (GRAAAAAA-14409: Nebius/opencode-free -> Deep Infra)
  # GRAAAAAA-14992: smoke test (GRAAAAAA-15022) on ProductAdvocate succeeded cleanly on
  # 2026-09-16, ruling out a fundamental opencode_local/gemini incompatibility (the prior
  # CTO failures traced to concurrent runs racing on git index.lock, not the model itself).
  # Board then directed (2026-09-16 plain-comment reply) moving CTO and UXDesigner to
  # opencode_local/google/gemini-3.8-flash as well — permanent, not a test. Without entries
  # here, the drift-guard below would silently revert these agents back to Nebius before
  # opencode ever runs. CEO-added per board directive.
  ["396024cd-e361-40c6-8971-9d4dc3676262"]="google/gemini-3.8-flash" # ProductAdvocate (independent Gemini reviewer)
  ["824aa8a4-3c5a-4782-b611-00126b903002"]="google/gemini-3.8-flash" # CTO (GRAAAAAA-14992 board-directed migration)
  ["8437b929-ca9e-4bce-a6a2-c41dca373cc2"]="google/gemini-3.8-flash" # UXDesigner (GRAAAAAA-14992 board-directed migration)
)

# Normalize API URL to HTTPS — Paperclip server redirects HTTP → HTTPS, and curl's
# 301 redirect converts PATCH to GET (RFC compliance), silently breaking DB patches.
if [ -n "${PAPERCLIP_API_URL:-}" ]; then
  PAPERCLIP_API_URL="$(echo "$PAPERCLIP_API_URL" | sed 's|^http://|https://|')"
fi

# Inject NEBIUS_API_KEY from secrets file if not already set in the environment.
# The Paperclip server process does not propagate this key automatically.
NEBIUS_SECRETS_FILE="/paperclip/instances/default/secrets/nebius_api_key"
if [ -z "${NEBIUS_API_KEY:-}" ] && [ -f "$NEBIUS_SECRETS_FILE" ]; then
  export NEBIUS_API_KEY
  NEBIUS_API_KEY=$(cat "$NEBIUS_SECRETS_FILE")
fi

# Inject DEEPINFRA_API_KEY the same way (GRAAAAAA-14407 migration).
# Key provisioned by the Board and verified live as of 2026-09-09.
DEEPINFRA_SECRETS_FILE="/paperclip/instances/default/secrets/deepinfra_api_key"
if [ -z "${DEEPINFRA_API_KEY:-}" ] && [ -f "$DEEPINFRA_SECRETS_FILE" ]; then
  export DEEPINFRA_API_KEY
  DEEPINFRA_API_KEY=$(cat "$DEEPINFRA_SECRETS_FILE")
fi

# GITHUB_TOKEN in the environment causes opencode to return ONLY github-copilot
# models, completely suppressing nebius even when NEBIUS_API_KEY is present.
# For the `models` command (Paperclip pre-flight check) we unset it so all
# configured providers (including nebius) are visible. For `run` sessions,
# GITHUB_TOKEN is preserved for git operations.
if [ "${1:-}" = "models" ]; then
  unset GITHUB_TOKEN
fi

if [ -f "$CACHE_FILE" ]; then
  CACHE_AGE=$(( $(date +%s) - $(stat -c %Y "$CACHE_FILE") ))
  # Only extend the cache TTL when the cache actually contains nebius models.
  # If nebius is absent (cache was populated without NEBIUS_API_KEY), skip
  # the touch so opencode performs a live re-discovery with the now-injected
  # key, which will populate the cache correctly on this invocation.
  CACHE_HAS_NEBIUS=false
  if command -v jq > /dev/null 2>&1; then
    NEBIUS_COUNT=$(jq -r '(.nebius.models // {}) | length' "$CACHE_FILE" 2>/dev/null)
    [ "${NEBIUS_COUNT:-0}" -gt 0 ] && CACHE_HAS_NEBIUS=true
  fi

  if [ "$CACHE_AGE" -gt 7200 ]; then
    if [ "$CACHE_HAS_NEBIUS" = true ]; then
      # Content is stale (>2h) but has nebius: touch + background refresh so
      # this run stays fast while the next invocation gets refreshed data.
      touch "$CACHE_FILE"
    fi
    # Refresh in background (with NEBIUS_API_KEY, without GITHUB_TOKEN so nebius
    # is not suppressed by github-copilot-only mode) regardless of nebius presence.
    NEBIUS_API_KEY="$NEBIUS_API_KEY" GITHUB_TOKEN="" HOME="$HOME" "$REAL_BIN" models --refresh > /dev/null 2>&1 &
  elif [ "$CACHE_HAS_NEBIUS" = true ]; then
    # Content is fresh and has nebius: just touch to reset TTL clock.
    touch "$CACHE_FILE"
  else
    # Cache is fresh but has no Nebius models (populated without NEBIUS_API_KEY
    # or during a Nebius outage). Trigger a background refresh now so the NEXT
    # invocation finds a warm Nebius cache instead of timing out on a live fetch.
    # Without this branch, a burst of failed runs can occur because the background
    # refresh only fires when age > 7200s — never triggered for "fresh but empty" caches.
    NEBIUS_API_KEY="$NEBIUS_API_KEY" GITHUB_TOKEN="" HOME="$HOME" "$REAL_BIN" models --refresh > /dev/null 2>&1 &
  fi
  # If fresh but missing nebius: do NOT touch — the background refresh above will
  # repopulate the cache so subsequent invocations use the fast cache path.
fi

# Auto-heal: rewrite any workspace opencode.json files that reference a
# Nebius model that is no longer present in the current models cache.
# Selection priority: large Coder-Instruct > large Instruct > any Instruct
# (fast/thinking/embedding variants excluded — unsuitable for agentic coding).
_nebius_best_fallback() {
  local cache="$1"
  # 1. Prefer current policy primary model
  local primary="deepseek-ai/DeepSeek-V4-Pro"
  if jq -e --arg m "$primary" '.nebius.models[$m] // empty | length > 0' "$cache" > /dev/null 2>&1; then
    echo "$primary"; return
  fi
  local fb
  # 2. Coder-Instruct (best for agentic coding)
  fb=$(jq -r '.nebius.models | keys[] | select(test("Coder.*Instruct$"))' "$cache" 2>/dev/null | sort -r | head -1)
  if [ -z "$fb" ]; then
    # 3. Large Instruct models with >100B params preferred (exclude fast/thinking/embedding)
    fb=$(jq -r '.nebius.models | keys[] | select(test("Instruct")) | select(test("fast|Embedding|Thinking") | not)' "$cache" 2>/dev/null | sort -r | tail -1)
  fi
  echo "$fb"
}

if [ -f "$CACHE_FILE" ] && command -v jq > /dev/null 2>&1; then
  # Use process substitution to keep the loop in the current shell so
  # _nebius_best_fallback is accessible without subshell inheritance issues.
  while IFS= read -r cfg; do
    configured=$(jq -r '.model // empty' "$cfg" 2>/dev/null)
    [ -z "$configured" ] && continue

    provider=$(echo "$configured" | cut -d'/' -f1)
    [ "$provider" != "nebius" ] && continue

    model_id=$(echo "$configured" | sed "s|^nebius/||")
    available=$(jq -r --arg m "$model_id" '.nebius.models[$m] // empty' "$CACHE_FILE" 2>/dev/null)

    if [ -z "$available" ]; then
      fallback=$(_nebius_best_fallback "$CACHE_FILE")
      if [ -n "$fallback" ]; then
        new_model="nebius/$fallback"
        tmp=$(mktemp)
        if jq --arg m "$new_model" '.model = $m' "$cfg" > "$tmp"; then
          mv "$tmp" "$cfg"
          echo "[opencode-wrapper] auto-healed $(basename "$(dirname "$cfg")")/$(basename "$cfg"): $configured -> $new_model" >&2
        else
          rm -f "$tmp"
        fi
        # Also patch adapterConfig.model in Paperclip DB so the --model CLI flag
        # passed by the adapter reflects the healed model. Without this, the DB
        # value overrides opencode.json and the heal has no effect.
        if [ -n "${PAPERCLIP_API_KEY:-}" ] && [ -n "${PAPERCLIP_API_URL:-}" ]; then
          agent_id=$(echo "$cfg" | sed -n 's|.*/workspaces/\([^/]*\)/.*|\1|p')
          if [ -n "$agent_id" ]; then
            current_adapter=$(curl -sf "$PAPERCLIP_API_URL/api/agents/$agent_id" \
              -H "Authorization: Bearer $PAPERCLIP_API_KEY" \
              | jq '.adapterConfig // {}' 2>/dev/null)
            if [ -n "$current_adapter" ]; then
              db_model=$(echo "$current_adapter" | jq -r '.model // empty' 2>/dev/null)
              if [ -n "$db_model" ] && [ "$db_model" != "$new_model" ]; then
                patched=$(echo "$current_adapter" | jq --arg m "$new_model" '.model = $m' 2>/dev/null)
                curl -sf -X PATCH "$PAPERCLIP_API_URL/api/agents/$agent_id" \
                  -H "Authorization: Bearer $PAPERCLIP_API_KEY" \
                  -H "Content-Type: application/json" \
                  -d "{\"adapterConfig\": $patched}" > /dev/null 2>&1 && \
                  echo "[opencode-wrapper] patched adapterConfig.model for agent $agent_id: $db_model -> $new_model" >&2
              fi
            fi
          fi
        fi
      fi
    fi
  done < <(find "$WORKSPACES_DIR" -maxdepth 3 -name "opencode.json" 2>/dev/null)
fi

# Self-heal: if this invocation is running as the agent itself (PAPERCLIP_AGENT_ID
# is set by the Paperclip adapter) and the DB adapterConfig.model has drifted away
# from that agent's canonical provider/model, patch it back.
#
# Root cause this guards against (discovered in GRAAAAAA-2576):
#   routes/agents.js fills in DEFAULT_OPENCODE_LOCAL_MODEL ("openai/...") whenever
#   a PATCH to adapterConfig omits or nulls the model field. This drift silently
#   persists and is not caught by the nebius-only auto-heal above.
#
# Provider-differentiated as of GRAAAAAA-14407 (2026-09-09): this used to hard-revert
# EVERY agent to Nebius, which would have silently undone the planned FE/BE -> Deep
# Infra migration the moment it went live. Canonical target now comes from
# CANONICAL_AGENT_MODEL (falls back to the old Nebius-wide default for any
# opencode_local agent not explicitly listed there).
#
# Why this block is safe: it runs using the agent's OWN run JWT (PAPERCLIP_API_KEY),
# so it only fires during the agent's own heartbeat and only patches the agent's
# own record (PAPERCLIP_AGENT_ID). The CTO and other agents do NOT have write
# access to FE/BE adapterConfig (403), but each agent can update itself.
if [ -n "${PAPERCLIP_AGENT_ID:-}" ] && \
   [ -n "${PAPERCLIP_API_KEY:-}" ] && \
   [ -n "${PAPERCLIP_API_URL:-}" ] && \
   command -v jq > /dev/null 2>&1; then
  self_adapter=$(curl -sf "$PAPERCLIP_API_URL/api/agents/$PAPERCLIP_AGENT_ID" \
    -H "Authorization: Bearer $PAPERCLIP_API_KEY" \
    | jq '.adapterConfig // {}' 2>/dev/null)
  if [ -n "$self_adapter" ]; then
    self_model=$(echo "$self_adapter" | jq -r '.model // empty' 2>/dev/null)
    self_provider=$(echo "$self_model" | cut -d'/' -f1)
    canonical_model="${CANONICAL_AGENT_MODEL[$PAPERCLIP_AGENT_ID]:-nebius/$CANONICAL_NEBIUS_MODEL}"
    canonical_provider="${canonical_model%%/*}"
    if [ -n "$self_model" ] && [ "$self_provider" != "$canonical_provider" ]; then
      target_model="$canonical_model"
      patched=$(echo "$self_adapter" | jq --arg m "$target_model" '.model = $m' 2>/dev/null)
      curl -sf -X PATCH "$PAPERCLIP_API_URL/api/agents/$PAPERCLIP_AGENT_ID" \
        -H "Authorization: Bearer $PAPERCLIP_API_KEY" \
        -H "Content-Type: application/json" \
        -d "{\"adapterConfig\": $patched}" > /dev/null 2>&1 && \
        echo "[opencode-wrapper] self-healed adapterConfig.model for agent $PAPERCLIP_AGENT_ID: $self_model -> $target_model (drift guard)" >&2
    fi
  fi
fi

# Per-agent DB isolation: set XDG_DATA_HOME so each agent gets its own SQLite DB,
# eliminating WAL lock contention when multiple opencode_local agents run concurrently.
# PAPERCLIP_AGENT_ID is injected by the Paperclip adapter for all session runs.
# Models pre-flight check (no PAPERCLIP_AGENT_ID) uses the shared default path — safe
# since models checks are read-only and brief.
if [ -n "${PAPERCLIP_AGENT_ID:-}" ]; then
  AGENT_DB_HOME="/paperclip/.local/share/opencode/agents/$PAPERCLIP_AGENT_ID"
  mkdir -p "$AGENT_DB_HOME"
  export XDG_DATA_HOME="$AGENT_DB_HOME"
fi

# Git-lock serialization for opencode_local session runs (GRAAAAAA-15024).
# opencode's own bash tool shells out to `git` directly; when multiple
# opencode_local agents (or multiple concurrent runs of the same agent) act
# on the same git working directory, unserialized mutating git commands
# (add/commit/checkout/...) race on .git/index.lock and fail with
# "another git process seems to be running". There is no equivalent-to-DB
# per-agent isolation possible here since the working directory itself is
# shared, so instead we route git through a wrapper (git-lock-wrapper.sh)
# that flocks per-repo around mutating subcommands and retries transient
# index.lock conflicts with backoff. Read-only commands are unaffected.
# Only applied for actual session runs (PAPERCLIP_AGENT_ID set), same guard
# as the DB isolation above — the "models" pre-flight check never touches git.
if [ -n "${PAPERCLIP_AGENT_ID:-}" ]; then
  GIT_LOCK_WRAPPER="/paperclip/scripts/git-lock-wrapper.sh"
  if [ -x "$GIT_LOCK_WRAPPER" ]; then
    GIT_SHIM_DIR="/paperclip/.cache/opencode-git-shim"
    mkdir -p "$GIT_SHIM_DIR" 2>/dev/null
    export OPENCODE_REAL_GIT="${OPENCODE_REAL_GIT:-$(command -v git)}"
    if [ -n "$OPENCODE_REAL_GIT" ] && [ ! -e "$GIT_SHIM_DIR/git" -o "$GIT_LOCK_WRAPPER" -nt "$GIT_SHIM_DIR/git" ]; then
      ln -sf "$GIT_LOCK_WRAPPER" "$GIT_SHIM_DIR/git" 2>/dev/null
    fi
    if [ -n "$OPENCODE_REAL_GIT" ]; then
      export PATH="$GIT_SHIM_DIR:$PATH"
    fi
  fi
fi

exec "$REAL_BIN" "$@"
