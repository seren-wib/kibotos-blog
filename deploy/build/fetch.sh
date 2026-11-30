#!/usr/bin/env bash
# Build Job steps 1 to 3 (SDD 4.9.2): clone main, take the code sha, hash the content,
# then wait until this Pod holds the og-cache lock. The lock is on the og-cache PVC
# (flock) instead of a Job list: the build namespace does not need permission to list
# Jobs, and that PVC is the shared mutable volume (FR-275).
#
# BUILD_LOCK=wait  the hold-lock sidecar already holds the flock and writes lock-acquired.
# BUILD_LOCK=self  this process holds the flock until it exits (one container, or a test).
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=common.sh
source "$SCRIPT_DIR/common.sh"

: "${STATE_DIR:?}"
: "${CONTENT_DIR:?}"
: "${OG_CACHE_DIR:?}"
: "${IMAGE:?}"
REPO_URL=${REPO_URL:-https://github.com/seren-wib/kibotos-blog.git}
BUILD_LOCK=${BUILD_LOCK:-self}

mkdir -p "$STATE_DIR"
date +%s > "$STATE_DIR/started-at"

echo "step 1: clone"
rm -rf "$STATE_DIR/repo"
# A directory path is a local clone. file:// is what makes --filter apply there.
clone_url=$REPO_URL
if [[ -d "$REPO_URL" ]]; then
  clone_url="file://$(cd "$REPO_URL" && pwd)"
fi
git clone --quiet --filter=blob:none "$clone_url" "$STATE_DIR/repo"
sha=$(node "$(native "$SCRIPT_DIR/code-sha.mjs")" "$(native "$STATE_DIR/repo")")
git -C "$STATE_DIR/repo" -c advice.detachedHead=false checkout --quiet --detach "$sha"
sha7=${sha:0:7}
printf '%s\n' "$sha" > "$STATE_DIR/code-sha"
printf '%s\n' "$sha7" > "$STATE_DIR/code-sha7"

hash=$(node "$(native "$SCRIPT_DIR/content-hash.mjs")" "$(native "$CONTENT_DIR")")
tag="${sha7}-${hash}"
printf '%s\n' "$tag" > "$STATE_DIR/tag"
printf '%s\n' "$hash" > "$STATE_DIR/content-hash"
echo "step 2: tag $tag"

echo "step 3: waiting for the og-cache lock"
if [[ "$BUILD_LOCK" == "wait" ]]; then
  while [[ ! -f "$STATE_DIR/lock-acquired" ]]; do
    sleep 10
  done
else
  mkdir -p "$OG_CACHE_DIR"
  exec 9>"$OG_CACHE_DIR/.build.lock"
  # flock(1) locks the inherited fd and exits. This shell keeps fd 9 open, so the lock
  # stays until this process exits.
  flock 9
fi

if crane digest "$IMAGE:$tag" >/dev/null 2>&1; then
  echo "nothing changed" | tee "$STATE_DIR/skip"
  exit 0
fi

if [[ "${BUILD_ONLY_IF_CODE_CHANGED:-}" == "1" ]]; then
  err="$STATE_DIR/crane.err"
  if ! config=$(crane config "$IMAGE:latest-build" 2>"$err"); then
    if grep -qiE 'MANIFEST_UNKNOWN|not found|NAME_UNKNOWN' "$err"; then
      config=""
    else
      cat "$err" >&2
      exit 1
    fi
  fi
  if [[ -n "$config" ]]; then
    latest=$(printf '%s\n' "$config" | node "$(native "$SCRIPT_DIR/image-labels.mjs")")
    latest_tag=$(printf '%s\n' "$latest" | sed -n '1p')
    if [[ -n "$latest_tag" && "$latest_tag" == "$sha7-"* ]]; then
      echo "nothing changed" | tee "$STATE_DIR/skip"
      exit 0
    fi
  fi
fi
