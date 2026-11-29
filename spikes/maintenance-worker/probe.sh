#!/usr/bin/env bash
# Usage: SPIKE_HOST=<worker-spike-host> bash probe.sh "<label>"   (SDD 3.3; appends to probe.log next to this file)
# One line per case: status, cf-cache-status, Location, x-spike-origin-status, total time, body md5.
H="https://${SPIKE_HOST:?set SPIKE_HOST to the test hostname}"
LOG="$(dirname "$0")/probe.log"
row() { # name, curl args...
  local name=$1; shift
  local hdr body
  hdr=$(mktemp); body=$(mktemp)
  local t
  t=$(curl -s -o "$body" -D "$hdr" -w '%{time_total}' "$@")
  printf '%-28s %s cache=%s loc=%s worker=%s t=%ss md5=%s\n' "$name" \
    "$(head -1 "$hdr" | awk '{print $2}')" \
    "$(grep -i '^cf-cache-status:' "$hdr" | awk '{print $2}' | tr -d '\r')" \
    "$(grep -i '^location:' "$hdr" | awk '{print $2}' | tr -d '\r')" \
    "$(grep -i '^x-spike-origin-status:' "$hdr" | awk '{print $2}' | tr -d '\r')" \
    "$t" "$(md5sum < "$body" | cut -c1-8)"
  rm -f "$hdr" "$body"
}
{
  echo "== $(date -u +%FT%TZ) $1"
  row "post-a kr (warm)" "$H/kr/blog/dev/git/post-a/"
  row "post-b en (warm)" "$H/en/blog/dev/git/post-b/"
  row "category kr (warm)" "$H/kr/blog/dev/git/"
  row "old url" "$H/blog/old-post"
  row "404 /kr/nope/" "$H/kr/nope/"
  row "/ ko-KR" -H "Accept-Language: ko-KR" "$H/"
  row "/ en-US" -H "Accept-Language: en-US" "$H/"
  for i in 1 2 3 4 5; do
    row "uncached $i" "$H/kr/blog/dev/git/post-a/?u=$(date +%s%N)$i"
  done
  row "throw (?spike-throw)" "$H/kr/blog/dev/git/post-b/?spike-throw=$(date +%s%N)"
} | tee -a "$LOG"
