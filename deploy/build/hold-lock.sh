#!/usr/bin/env bash
# Sidecar for the build Pod. Holds the og-cache flock until the Pod stops, so the next
# build's fetch (BUILD_LOCK=wait) stays in step 3 for the whole of this Pod (FR-275).
# Kubernetes stops the sidecar when the Job ends, which releases the lock.
set -euo pipefail

: "${STATE_DIR:?}"
: "${OG_CACHE_DIR:?}"
mkdir -p "$STATE_DIR" "$OG_CACHE_DIR"
exec 9>"$OG_CACHE_DIR/.build.lock"
echo "hold-lock: waiting"
flock 9
touch "$STATE_DIR/lock-acquired"
echo "hold-lock: acquired"
trap 'rm -f "$STATE_DIR/lock-acquired"' EXIT
interval=${HOLD_LOCK_INTERVAL:-3600}
while [[ ! -f "$STATE_DIR/lock-release" ]]; do
  sleep "$interval"
done
