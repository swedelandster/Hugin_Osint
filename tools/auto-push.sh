#!/usr/bin/env bash
set -u
REPO="/home/thomas/Desktop/Hugin_OSINT"
BRANCH="main"
REMOTE="origin"
DEBOUNCE="${AUTOPUSH_DEBOUNCE:-8}"
INTERVAL="${AUTOPUSH_INTERVAL:-3}"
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

log "watcher started (debounce=${DEBOUNCE}s interval=${INTERVAL}s)"

dirty_hash(){
  git status --porcelain --untracked-files=all 2>/dev/null | sha1sum | awk '{print $1}'
}

push_changes(){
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
  git -c user.name="Thomas" -c user.email="thomas@users.noreply.github.com" \
    commit -m "$msg" >>"$LOG" 2>&1 || { log "commit failed"; return 1; }
  if git push "$REMOTE" "$BRANCH" >>"$LOG" 2>&1; then
    log "pushed to $REMOTE/$BRANCH ($(git rev-parse --short HEAD))"
    return 0
  else
    log "push failed; will retry"
    return 1
  fi
}

# Sync any dirty state on startup after debounce
if [[ -n "$(git status --porcelain --untracked-files=all 2>/dev/null)" ]]; then
  log "dirty on startup; waiting ${DEBOUNCE}s"
  sleep "$DEBOUNCE"
  push_changes || true
fi

last="$(dirty_hash)"
while true; do
  sleep "$INTERVAL"
  cur="$(dirty_hash)"
  [[ "$cur" == "$last" ]] && continue
  last="$cur"
  # debounce: wait until state settles
  while true; do
    sleep "$DEBOUNCE"
    cur2="$(dirty_hash)"
    [[ "$cur2" == "$cur" ]] && break
    cur="$cur2"
  done
  push_changes || true
  last="$(dirty_hash)"
done
