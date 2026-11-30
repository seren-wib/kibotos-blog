#!/usr/bin/env bash
# Build Job steps 4 and 5 (SDD 4.9.2): npm ci, npm run build, this build's static-own.txt,
# npm prune, then the two previous images. A failure here does not push (NFR-6).
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=common.sh
source "$SCRIPT_DIR/common.sh"

: "${STATE_DIR:?}"
: "${CONTENT_DIR:?}"
: "${OG_CACHE_DIR:?}"
: "${IMAGE:?}"

if [[ -f "$STATE_DIR/skip" ]]; then
  echo "nothing changed"
  exit 0
fi

repo="$STATE_DIR/repo"
echo "step 4: build"
(
  cd "$repo"
  npm ci
  npm run build
  node "$(native "$SCRIPT_DIR/static-own.mjs")" "$(native "$repo/.next")"
  npm prune --omit=dev
)

posts=$(node "$(native "$SCRIPT_DIR/post-count.mjs")" "$(native "$repo/public")")
printf '%s\n' "$posts" > "$STATE_DIR/posts"
echo "$posts"

echo "step 5: previous"
err="$STATE_DIR/crane.err"
if ! config=$(crane config "$IMAGE:latest-build" 2>"$err"); then
  if grep -qiE 'MANIFEST_UNKNOWN|not found|NAME_UNKNOWN' "$err"; then
    printf '\n' > "$STATE_DIR/prev-tag"
    echo "step 5: previous none"
    exit 0
  fi
  cat "$err" >&2
  exit 1
fi

parsed=$(printf '%s\n' "$config" | node "$(native "$SCRIPT_DIR/image-labels.mjs")")
first=$(printf '%s\n' "$parsed" | sed -n '1p')
second=$(printf '%s\n' "$parsed" | sed -n '2p')
printf '%s\n' "$first" > "$STATE_DIR/prev-tag"

export_one() {
  local ref="$1" dest="$2"
  mkdir -p "$dest"
  crane export "$IMAGE:$ref" - | tar -x -C "$dest"
}

if [[ -n "$first" ]]; then
  export_one "$first" "$STATE_DIR/prev-1"
fi
if [[ -n "$second" ]]; then
  export_one "$second" "$STATE_DIR/prev-2"
fi
if [[ -z "$first" && -z "$second" ]]; then
  echo "step 5: previous none"
else
  echo "step 5: previous ${first:-none} ${second:-none}"
fi
