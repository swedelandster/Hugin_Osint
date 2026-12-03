#!/usr/bin/env bash
set -u
REPO="/home/thomas/Desktop/Hugin_OSINT"
BRANCH="main"
REMOTE="origin"
DEBOUNCE="${AUTOPUSH_DEBOUNCE:-8}"
INTERVAL="${AUTOPUSH_INTERVAL:-3}"
RETRY="${AUTOPUSH_RETRY:-60}"
LOG="/tmp/opencode/hugin-autopush.log"
LOCK="/tmp/opencode/hugin-autopush.lock"
mkdir -p /tmp/opencode
exec 9>"$LOCK"
if ! flock -n 9; then
  echo "$(date -Is) watcher already running" >>"$LOG"
  exit 0
fi
log(){ printf '%s %s\n' "$(date -Is)" "$*" >>"$LOG"; }
cd "$REPO" || { log "repo not found: $REPO"; exit 1; }

log "watcher started (debounce=${DEBOUNCE}s interval=${INTERVAL}s retry=${RETRY}s)"

dirty_hash(){
  git status --porcelain --untracked-files=all 2>/dev/null | sha1sum | awk '{print $1}'
}

repo_busy(){
  local gitdir
  gitdir="$(git rev-parse --git-dir 2>/dev/null)" || return 0
  [ -f "$gitdir/MERGE_HEAD" ] || [ -d "$gitdir/rebase-merge" ] || [ -d "$gitdir/rebase-apply" ] || [ -f "$gitdir/CHERRY_PICK_HEAD" ]
}

push_changes(){
  if repo_busy; then
    log "repo busy (merge/rebase/cherry-pick); skipping"
    return 1
  fi
  local n
  n=$(git status --porcelain --untracked-files=all | wc -l | tr -d ' ')
  [[ "$n" == "0" ]] && return 0
  log "detected $n changed/untracked path(s); staging"
  git add -A >>"$LOG" 2>&1 || { log "git add failed"; return 1; }
  if git diff --cached --quiet; then
    log "nothing staged after add"
    return 0
  fi
  local msg="Auto: $(date '+%Y-%m-%d %H:%M:%S %z')"
  if ! git -c user.name="Thomas" -c user.email="thomas@users.noreply.github.com" \
    commit -m "$msg" >>"$LOG" 2>&1; then
    log "commit failed"
    return 1
  fi
  if git push "$REMOTE" "$BRANCH" >>"$LOG" 2>&1; then
    log "pushed to $REMOTE/$BRANCH ($(git rev-parse --short HEAD))"
    return 0
  fi
  log "push failed; will retry"
  return 1
}

# Sync any dirty state on startup after debounce
if [[ -n "$(git status --porcelain --untracked-files=all 2>/dev/null)" ]]; then
  log "dirty on startup; waiting ${DEBOUNCE}s"
  sleep "$DEBOUNCE"
  push_changes || true
fi

last="$(dirty_hash)"
last_attempt=$(date +%s)
while true; do
  sleep "$INTERVAL"
  cur="$(dirty_hash)"
  now=$(date +%s)
  if [[ "$cur" != "$last" ]]; then
    last="$cur"
    # debounce: wait until state settles
    while true; do
      sleep "$DEBOUNCE"
      cur2="$(dirty_hash)"
      [[ "$cur2" == "$cur" ]] && break
      cur="$cur2"
    done
    push_changes || true
    last_attempt=$(date +%s)
    last="$(dirty_hash)"
  elif [[ -n "$(git status --porcelain --untracked-files=all 2>/dev/null)" ]] && (( now - last_attempt >= RETRY )); then
    log "dirty state still pending; retrying push"
    push_changes || true
    last_attempt=$(date +%s)
    last="$(dirty_hash)"
  fi
done
