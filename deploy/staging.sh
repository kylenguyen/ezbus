#!/usr/bin/env bash
# Deploy a test copy of ezbus to as1, to try a change before it reaches production (ezbus.sg).
#
#   deploy/staging.sh [--skip-tests] [--here] [REF]     REF: tag, commit or origin/<branch>; default: this checkout's HEAD
#
# Run from sovrin, the script sends itself to $EZBUS_STAGING_HOST (default as1) through sovrin's host-ssh.sh
# ($HOST_SSH, default ~/workspace/sovrin/hosts/sovrin/tools/host-ssh.sh) and runs there. With --here it deploys
# on the current host and REF is required.
# Push REF to a branch first, not to main: a push to main builds the image production pulls.
# The clone lives at ~/apps/ezbus-staging, checked out detached at REF. Optional config is in
# ~/apps/ezbus-staging.env. If the service does not come up, the previously deployed commit is restored.

set -euo pipefail

NAME=ezbus-staging
DEPLOY_HOST="${EZBUS_STAGING_HOST:-as1}"
HOST_SSH="${HOST_SSH:-$HOME/workspace/sovrin/hosts/sovrin/tools/host-ssh.sh}"

skip_tests=0
here=0
url=""
ref=""

while (($#)); do
  case "$1" in
    --skip-tests) skip_tests=1; shift ;;
    --here) here=1; shift ;;
    --url) url="$2"; shift 2 ;;
    -h|--help) sed -n '2,12p' "$0"; exit 0 ;;
    -*) printf 'unknown option: %s\n' "$1" >&2; exit 2 ;;
    *) ref="$1"; shift ;;
  esac
done

log() { printf '[deploy %s] %s\n' "$NAME" "$*"; }
die() { printf '[deploy %s] error: %s\n' "$NAME" "$*" >&2; exit 1; }

if ((!here)); then
  [[ -x "$HOST_SSH" ]] || die "$HOST_SSH not found; set HOST_SSH, or run on $DEPLOY_HOST with --here"
  repo=$(cd "$(dirname "$0")/.." && pwd)
  if [[ -z "$ref" ]]; then
    [[ -z "$(git -C "$repo" status --porcelain)" ]] || die "uncommitted changes; commit and push them, or name a REF"
    ref=$(git -C "$repo" rev-parse HEAD)
    git -C "$repo" fetch --quiet origin
    [[ -n "$(git -C "$repo" branch -r --contains "$ref")" ]] || die "${ref:0:7} is not pushed; push it to a branch first, not to main"
  fi
  url="${url:-$(git -C "$repo" remote get-url origin)}"
  args=(--here --url "$url")
  if ((skip_tests)); then args+=(--skip-tests); fi
  log "deploying $ref on $DEPLOY_HOST through host-ssh.sh"
  exec "$HOST_SSH" "$DEPLOY_HOST" -- "bash -s -- $(printf '%q ' "${args[@]}" "$ref")" <"$0"
fi

[[ -n "$ref" ]] || die "--here needs a REF"

APPS_DIR="${APPS_DIR:-$HOME/apps}"
APP_DIR="$APPS_DIR/$NAME"
STATE_DIR="$APPS_DIR/deployed"
UNIT=$NAME.service
UNIT_DIR="$HOME/.config/systemd/user"
HEALTH_URL=http://127.0.0.1:8830/healthz
export PATH="$HOME/.local/share/mise/shims:$HOME/.local/bin:$PATH"
export XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"

if [[ ! -d "$APP_DIR/.git" ]]; then
  git clone --quiet "$url" "$APP_DIR"
fi
cd "$APP_DIR"
mkdir -p "$STATE_DIR" "$UNIT_DIR"
git fetch --quiet --tags --prune origin
sha=$(git rev-parse --verify --quiet "$ref^{commit}") || die "unknown ref: $ref"
git cat-file -e "$sha:deploy/$UNIT" 2>/dev/null || die "$ref has no deploy/$UNIT; rebase it onto a commit that does"

# The last commit that came up healthy; empty on the first deploy, when there is nothing to go back to.
prev=""
if [[ -f "$STATE_DIR/$NAME" ]]; then
  read -r prev _ <"$STATE_DIR/$NAME"
fi

# stdin is this script when it runs over SSH, so nothing below may read it.
build() {
  # Chained, because set -e is off inside a function called before ||.
  git checkout --quiet --detach "$1" &&
    rm -rf dist &&
    npm ci --no-audit --no-fund --loglevel=error </dev/null &&
    npm run --silent build </dev/null
}

start() {
  cp "deploy/$UNIT" "$UNIT_DIR/$UNIT"
  systemctl --user daemon-reload
  systemctl --user enable --quiet "$UNIT"
  systemctl --user restart "$UNIT"
}

# Puts the previous commit back. Restarts it too, because the pages are served straight from the checkout.
restore() {
  if [[ -z "$prev" ]]; then
    systemctl --user disable --quiet --now "$UNIT" 2>/dev/null || true
    die "$1; there is no earlier deploy to restore"
  fi
  log "$1; rolling back to ${prev:0:7}"
  build "$prev"
  start
  die "deploy of $ref failed; restored ${prev:0:7}"
}

build "$sha" || restore "build failed"
if ((!skip_tests)); then
  npm test </dev/null || restore "tests failed"
fi
start

healthy() {
  local i
  for ((i = 0; i < 30; i++)); do
    sleep 1
    if systemctl --user is-active --quiet "$UNIT" && curl -fsS -o /dev/null --max-time 3 "$HEALTH_URL" 2>/dev/null; then
      return 0
    fi
  done
  return 1
}

if ! healthy; then
  journalctl --user -u "$UNIT" -n 30 --no-pager >&2
  restore "$UNIT is not healthy at $HEALTH_URL"
fi

printf '%s %s %s\n' "$sha" "$ref" "$(date -Is)" >"$STATE_DIR/$NAME"
printf '%s %s %s %s\n' "$(date -Is)" "$NAME" "$sha" "$ref" >>"$STATE_DIR/history.log"
log "deployed ${sha:0:7}; $UNIT is up"
curl -fsS "$HEALTH_URL"
echo
