#!/bin/bash
# Serializes git-mutating operations per-repository to eliminate the
# `fatal: ... index.lock: File exists` race that occurs when multiple
# opencode_local runs (or multiple concurrent sessions of the same agent)
# execute git commands against the SAME working directory at the same time
# (GRAAAAAA-15024).
#
# Installed ahead of the real `git` binary in PATH by opencode-wrapper.sh
# for opencode_local session runs only (mirrors the per-agent XDG_DATA_HOME
# DB isolation in that script, but for git instead of the opencode SQLite
# DB). Only mutating subcommands are serialized; read-only commands
# (status/diff/log/show/rev-parse/...) pass straight through so this adds
# no latency or contention for the common case.
set -u

REAL_GIT="${OPENCODE_REAL_GIT:-}"
if [ -z "$REAL_GIT" ] || [ ! -x "$REAL_GIT" ]; then
  # Fallback: find the next `git` on PATH that isn't this wrapper.
  REAL_GIT=$(PATH="${PATH#*:}" command -v git 2>/dev/null)
fi
if [ -z "$REAL_GIT" ]; then
  echo "[git-lock-wrapper] could not locate real git binary" >&2
  exit 127
fi

# Find the subcommand, properly skipping global flags and their arguments (e.g. `git -c foo=bar stash` or `git -C dir commit`)
subcmd=""
skip_next=false
for arg in "$@"; do
  if [ "$skip_next" = true ]; then
    skip_next=false
    continue
  fi
  case "$arg" in
    -c|-C|--git-dir|--work-tree)
      skip_next=true
      continue
      ;;
    -*)
      continue
      ;;
    *)
      subcmd="$arg"
      break
      ;;
  esac
done

case "$subcmd" in
  add|commit|checkout|switch|restore|merge|rebase|reset|stash|pull|push|fetch|\
  apply|cherry-pick|revert|tag|branch|rm|mv|gc|am|reflog|worktree|clean|submodule)
    ;;
  *)
    exec "$REAL_GIT" "$@"
    ;;
esac

# Resolve the per-worktree git-dir (where index.lock actually lives) so
# concurrent processes against the SAME working directory serialize, while
# unrelated repos/worktrees never contend with each other.
git_dir=$("$REAL_GIT" rev-parse --git-dir 2>/dev/null)
if [ -z "$git_dir" ]; then
  # Not a git repo (or detection failed) — fall through, git itself will
  # report the real error.
  exec "$REAL_GIT" "$@"
fi
case "$git_dir" in
  /*) : ;;
  *) git_dir="$(pwd)/$git_dir" ;;
esac

LOCK_DIR="${OPENCODE_GIT_LOCK_DIR:-/paperclip/.cache/git-locks}"
mkdir -p "$LOCK_DIR" 2>/dev/null
lock_hash=$(printf '%s' "$git_dir" | md5sum | cut -d' ' -f1)
LOCK_FILE="$LOCK_DIR/$lock_hash.lock"

# If an ancestor process in this tree already holds the repository lock,
# execute the real git command directly without nested flocking to prevent deadlocks
# from hooks (e.g. pre-commit -> lint-staged -> git stash).
if [ "${OPENCODE_GIT_LOCK_ACQUIRED:-}" = "$lock_hash" ]; then
  exec "$REAL_GIT" "$@"
fi

max_attempts=5
attempt=0
backoff=1
status=0
tmp_err=$(mktemp)
trap 'rm -f "$tmp_err"' EXIT

while [ "$attempt" -lt "$max_attempts" ]; do
  attempt=$((attempt + 1))
  : > "$tmp_err"
  (
    exec 200>"$LOCK_FILE"
    flock -w 60 200 || exit 99
    export OPENCODE_GIT_LOCK_ACQUIRED="$lock_hash"
    "$REAL_GIT" "$@" 2>"$tmp_err"
  )
  status=$?

  if [ "$status" -eq 99 ]; then
    # Could not acquire the per-repo lock within 60s (another mutating git
    # call is still running) — retry with backoff instead of failing the
    # whole tool call outright.
    echo "[git-lock-wrapper] timed out waiting for repo lock on $git_dir, retrying ($attempt/$max_attempts)..." >&2
    sleep "$backoff"
    backoff=$((backoff * 2))
    continue
  fi

  if [ "$status" -ne 0 ] && (grep -qi "index\.lock" "$tmp_err" || grep -qi "could not write index" "$tmp_err"); then
    # A stale index.lock survived even under flock — e.g. left behind by a
    # git process that bypassed this wrapper (direct absolute-path git call,
    # or a crash before this hardening was deployed). Clear it and retry;
    # our own flock still guarantees only one such retry runs at a time.
    stale_lock=$(grep -oE '[^ ]*index\.lock' "$tmp_err" | tr -d "'" | head -1)
    if [ -z "$stale_lock" ] || [ ! -f "$stale_lock" ]; then
      if [ -f "$git_dir/index.lock" ]; then
        stale_lock="$git_dir/index.lock"
      fi
    fi
    if [ -n "$stale_lock" ] && [ -f "$stale_lock" ]; then
      rm -f "$stale_lock"
      echo "[git-lock-wrapper] removed stale $stale_lock, retrying ($attempt/$max_attempts)..." >&2
      sleep "$backoff"
      backoff=$((backoff * 2))
      continue
    fi
  fi

  cat "$tmp_err" >&2
  exit "$status"
done

cat "$tmp_err" >&2
exit "$status"
