#!/usr/bin/env bash
# Push container, after the BuildKit container has written the OCI tar (SDD 4.9.2 step 6).
# The registry credential is the docker config mounted into this container. This script
# does not read it, print it, or embed it. A failed tag push pushes nothing. A failed
# latest-build push, after the tag push succeeded, is a warning and exit 0: the new tag
# is already in the registry, and the next build will carry one fewer old chunk.
set -euo pipefail

: "${STATE_DIR:?}"
: "${IMAGE:?}"

if [[ -f "$STATE_DIR/skip" ]]; then
  echo "nothing changed"
  exit 0
fi

read -r tag < "$STATE_DIR/tag"
archive="$STATE_DIR/image.tar"
if [[ ! -f "$archive" ]]; then
  echo "oci archive missing" >&2
  exit 1
fi

echo "step 7: push"
if ! crane push "$archive" "$IMAGE:$tag"; then
  echo "tag push failed" >&2
  exit 1
fi
if ! crane push "$archive" "$IMAGE:latest-build"; then
  echo "warning: latest-build push failed"
  exit 0
fi
echo "tag: $tag"
