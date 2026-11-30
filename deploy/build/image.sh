#!/usr/bin/env bash
# Build Job step 6, the BuildKit container (SDD 4.9.2). It writes an OCI tar and stops.
# It does not push, and it does not read the push secret: push is a later container (NFR-42).
set -euo pipefail
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=common.sh
source "$SCRIPT_DIR/common.sh"

: "${STATE_DIR:?}"

if [[ -f "$STATE_DIR/skip" ]]; then
  echo "nothing changed"
  exit 0
fi

repo="$STATE_DIR/repo"
echo "step 6: oci"

args=("$(native "$repo/.next/static")")
if [[ -f "$STATE_DIR/prev-1/app/.next/static-own.txt" ]]; then
  args+=("$(native "$STATE_DIR/prev-1/app/.next/static")" "$(native "$STATE_DIR/prev-1/app/.next/static-own.txt")")
fi
if [[ -f "$STATE_DIR/prev-2/app/.next/static-own.txt" ]]; then
  args+=("$(native "$STATE_DIR/prev-2/app/.next/static")" "$(native "$STATE_DIR/prev-2/app/.next/static-own.txt")")
fi
node "$(native "$SCRIPT_DIR/merge-static.mjs")" "${args[@]}"

read -r code < "$STATE_DIR/code-sha7"
read -r hash < "$STATE_DIR/content-hash"
prev=""
if [[ -f "$STATE_DIR/prev-tag" ]]; then
  read -r prev < "$STATE_DIR/prev-tag" || true
fi

buildctl build \
  --frontend=dockerfile.v0 \
  --local "context=$(native "$repo")" \
  --local "dockerfile=$(native "$repo")" \
  --opt "label:org.kibotos.code-sha=${code}" \
  --opt "label:org.kibotos.content-hash=${hash}" \
  --opt "label:org.kibotos.prev=${prev}" \
  --output "type=oci,dest=$(native "$STATE_DIR/image.tar")"

read -r tag < "$STATE_DIR/tag"
read -r start < "$STATE_DIR/started-at"
now=$(date +%s)
echo "tag: $tag"
echo "elapsed: $((now - start))s"
cat "$STATE_DIR/posts"
